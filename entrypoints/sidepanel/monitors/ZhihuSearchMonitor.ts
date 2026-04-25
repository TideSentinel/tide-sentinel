import type { ZhihuSearchResult } from '../types/search';

interface ZhihuSearchItem {
  object?: {
    type?: string;
    id?: string | number;
    title?: string;
    excerpt?: string;
    updated_time?: number;
    created_time?: number;
    voteup_count?: number;
    comment_count?: number;
    thumbnail?: string;
    thumbnail_extra_info?: { url?: string };
    question?: {
      id?: string | number;
      title?: string;
    };
    author?: {
      name?: string;
      avatar_url?: string;
    };
  };
}

export class ZhihuSearchMonitor {
  async checkReadyStatus(): Promise<boolean> {
    try {
      const cookies = await this.getCookies();
      return cookies.length > 0;
    } catch {
      return false;
    }
  }

  async searchByKeyword(keyword: string, limit = 20): Promise<ZhihuSearchResult[]> {
    try {
      const isReady = await this.checkReadyStatus();
      if (!isReady) {
        console.error('知乎 Cookie 不可用，未在当前浏览器中读取到 zhihu.com 相关 Cookie');
        return [];
      }

      const url = this.buildUrl(keyword, limit);
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/plain, */*',
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) {
        throw new Error(`知乎搜索失败: ${response.status}`);
      }

      const data = await response.json();
      const items = Array.isArray(data?.data) ? (data.data as ZhihuSearchItem[]) : [];
      return items.map((item) => this.parseItem(item)).filter(Boolean) as ZhihuSearchResult[];
    } catch (error) {
      console.error('Zhihu search failed:', error);
      return [];
    }
  }

  private buildUrl(keyword: string, limit: number): string {
    const params = new URLSearchParams({
      gk_version: 'gz-gaokao',
      t: 'general',
      q: keyword,
      correction: '1',
      offset: '0',
      limit: String(limit),
      filter_fields: '',
      lc_idx: '0',
      show_all_topics: '0',
      search_source: 'Filter',
      time_interval: 'a_day',
    });

    return `https://www.zhihu.com/api/v4/search_v3?${params.toString()}`;
  }

  private parseItem(item: ZhihuSearchItem): ZhihuSearchResult | null {
    const obj = item.object;
    if (!obj) {
      return null;
    }

    const objType = obj.type ?? '';
    const objId = obj.id;
    const rawTitle = obj.title || obj.question?.title || '无标题';
    const title = rawTitle.replace(/<em>/g, '').replace(/<\/em>/g, '');
    const image = obj.thumbnail || obj.thumbnail_extra_info?.url || '';
    const authorName = obj.author?.name || '匿名用户';
    const authorAvatar = obj.author?.avatar_url || '';

    let link = `https://www.zhihu.com/${objType}/${objId}`;
    if (objType === 'answer') {
      link = `https://www.zhihu.com/question/${obj.question?.id}/answer/${objId}`;
    } else if (objType === 'article') {
      link = `https://zhuanlan.zhihu.com/p/${objId}`;
    }

    return {
      id: String(objId || link),
      title,
      content: obj.excerpt || '无摘要',
      created_at: this.formatTimestamp(obj.updated_time || obj.created_time),
      link,
      votes: Number(obj.voteup_count || 0),
      comments: Number(obj.comment_count || 0),
      hasVideo: objType === 'zvideo',
      images: image ? [image] : [],
      author: {
        name: authorName,
        avatar: authorAvatar,
      },
    };
  }

  private formatTimestamp(value?: number): string {
    if (!value) {
      return new Date().toISOString();
    }

    return new Date(value * 1000).toISOString();
  }

  private async getCookies() {
    const [rootCookies, parentCookies, siteCookies] = await Promise.all([
      browser.cookies.getAll({ domain: 'zhihu.com' }),
      browser.cookies.getAll({ domain: '.zhihu.com' }),
      browser.cookies.getAll({ domain: 'www.zhihu.com' }),
    ]);

    return [...rootCookies, ...parentCookies, ...siteCookies];
  }
}

export const zhihuSearchMonitor = new ZhihuSearchMonitor();
