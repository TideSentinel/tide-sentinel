import type { TiebaPostResult } from '../types/search';

interface TiebaMediaItem {
  type?: string;
  big_pic?: string;
  water_pic?: string;
  small_pic?: string;
  vpic?: string;
  vhsrc?: string;
  width?: number | string;
  height?: number | string;
}

interface TiebaApiItem {
  tid?: string | number;
  title?: string;
  content?: string;
  time?: string | number;
  post_num?: number;
  like_num?: number;
  pb_url?: string;
  user?: {
    user_name?: string;
    show_nickname?: string;
    portrait?: string;
  };
  forum_info?: {
    forum_name?: string;
    avatar?: string;
    concern_num?: number;
    post_num?: number;
  };
  media?: TiebaMediaItem[];
}

export class TiebaSearchMonitor {
  async checkReadyStatus(): Promise<boolean> {
    try {
      const cookies = await this.getCookies();
      return cookies.length > 0;
    } catch {
      return false;
    }
  }

  async searchByKeyword(keyword: string, page = 1, pageSize = 20): Promise<TiebaPostResult[]> {
    try {
      const isReady = await this.checkReadyStatus();
      if (!isReady) {
        console.error('贴吧 Cookie 不可用，未在当前浏览器中读取到 baidu.com / tieba.baidu.com 相关 Cookie');
        return [];
      }

      const url = this.buildUrl(keyword, page, pageSize);
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/plain, */*',
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) {
        throw new Error(`贴吧搜索失败: ${response.status}`);
      }

      const data = await response.json();
      const postList = Array.isArray(data?.data?.post_list) ? (data.data.post_list as TiebaApiItem[]) : [];
      return postList.map((item) => this.parseItem(item)).filter(Boolean) as TiebaPostResult[];
    } catch (error) {
      console.error('Tieba search failed:', error);
      return [];
    }
  }

  private buildUrl(keyword: string, page: number, pageSize: number): string {
    const params = new URLSearchParams({
      rn: String(pageSize),
      st: '1',
      word: keyword,
      pn: String(page),
      come_from: 'search',
      subapp_type: 'pc',
      _client_type: '20',
      sign: 'd5d245b4ab860f5818376408bc2234f5',
    });

    return `https://tieba.baidu.com/mo/q/search/thread?${params.toString()}`;
  }

  private parseItem(item: TiebaApiItem): TiebaPostResult | null {
    const mediaItems = Array.isArray(item.media) ? item.media : [];
    const images: string[] = [];
    const videos: TiebaPostResult['media']['videos'] = [];

    for (const media of mediaItems) {
      if (media.type === 'pic') {
        const imageUrl = media.big_pic || media.water_pic || media.small_pic || '';
        if (imageUrl) {
          images.push(imageUrl);
        }
      }

      if (media.type === 'flash' || media.type === 'video') {
        videos.push({
          cover: media.vpic || '',
          url: media.vhsrc || '',
          width: Number(media.width || 0),
          height: Number(media.height || 0),
        });
      }
    }

    const link = item.pb_url || '';
    const createdAt = this.formatTimestamp(item.time);
    const forum = item.forum_info || {};
    const user = item.user || {};

    return {
      id: String(item.tid || link || `${item.title || 'tieba'}-${createdAt}`),
      title: item.title || '无标题',
      content: item.content || '',
      created_at: createdAt,
      replyCount: Number(item.post_num || 0),
      likeCount: Number(item.like_num || 0),
      link,
      user: {
        loginName: user.user_name || '',
        nickname: user.show_nickname || user.user_name || '匿名用户',
        avatar: user.portrait || '',
      },
      forum: {
        name: forum.forum_name || '',
        avatar: forum.avatar || '',
        members: Number(forum.concern_num || 0),
        totalPosts: Number(forum.post_num || 0),
      },
      media: {
        images,
        videos,
      },
    };
  }

  private formatTimestamp(value?: string | number): string {
    if (!value) {
      return new Date().toISOString();
    }

    const numeric = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(numeric) && numeric > 0) {
      return new Date(numeric * 1000).toISOString();
    }

    return new Date().toISOString();
  }

  private async getCookies() {
    const [baiduCookies, rootCookies, tiebaCookies] = await Promise.all([
      browser.cookies.getAll({ domain: 'baidu.com' }),
      browser.cookies.getAll({ domain: '.baidu.com' }),
      browser.cookies.getAll({ domain: 'tieba.baidu.com' }),
    ]);

    return [...baiduCookies, ...rootCookies, ...tiebaCookies];
  }
}

export const tiebaSearchMonitor = new TiebaSearchMonitor();
