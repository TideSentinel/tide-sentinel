import type { WeiboPostResult } from '../types/search';

/**
 * 微博关键字搜索监控器
 * 通过浏览器 Cookie 调用微博搜索接口
 */
export class WeiboSearchMonitor {
  async checkLoginStatus(): Promise<boolean> {
    try {
      const cookies = await browser.cookies.getAll({ domain: '.weibo.com' });
      return !!cookies.find(c => c.name === 'SUB')?.value;
    } catch {
      return false;
    }
  }

  async searchByKeyword(keyword: string): Promise<WeiboPostResult[]> {
    const headers = await this.buildHeaders();

    // 预热：访问主页激活 Session
    await fetch('https://weibo.com/', {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(10000),
    }).catch(() => {});

    const url = `https://weibo.com/ajax/statuses/search?q=${encodeURIComponent(keyword)}&type=all`;
    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) throw new Error(`微博搜索失败: ${response.status}`);

    const data = await response.json();
    const statuses: any[] = data?.statuses ?? [];
    return statuses.map(s => this.parseStatus(s)).filter(Boolean) as WeiboPostResult[];
  }

  private async buildHeaders(): Promise<HeadersInit> {
    const cookies = await browser.cookies.getAll({ domain: '.weibo.com' });
    const getCookie = (name: string) => cookies.find(c => c.name === name)?.value ?? '';
    const xsrfToken = getCookie('XSRF-TOKEN');
    const cookieStr = cookies.map(c => `${c.name}=${c.value}`).join('; ');

    return {
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'accept': 'application/json, text/plain, */*',
      'accept-language': 'zh-CN,zh;q=0.9',
      'referer': 'https://weibo.com/',
      'x-requested-with': 'XMLHttpRequest',
      ...(xsrfToken ? { 'x-xsrf-token': xsrfToken } : {}),
      'cookie': cookieStr,
    };
  }

  private parseStatus(s: any): WeiboPostResult | null {
    try {
      const user = s.user ?? {};
      const uid = user.id?.toString() ?? '';
      const mblogid = s.mblogid ?? '';

      let text = s.text_raw ?? s.text ?? '';
      text = text.replace(/<[^>]+>/g, '').trim();

      const picInfos: Record<string, any> = s.pic_infos ?? {};
      const picIds: string[] = s.pic_ids ?? [];
      const images = picIds
        .map(id => {
          const pic = picInfos[id];
          return pic?.largest?.url ?? pic?.large?.url ?? '';
        })
        .filter(Boolean);

      return {
        id: s.idstr ?? s.id?.toString() ?? '',
        text,
        created_at: this.parseWeiboDate(s.created_at),
        author: {
          name: user.screen_name ?? '',
          uid,
          avatar: user.avatar_large ?? user.profile_image_url ?? '',
        },
        stats: {
          likes: s.attitudes_count ?? 0,
          comments: s.comments_count ?? 0,
          reposts: s.reposts_count ?? 0,
        },
        images,
        link: `https://weibo.com/${uid}/${mblogid}`,
      };
    } catch {
      return null;
    }
  }

  private parseWeiboDate(dateStr: string): string {
    if (!dateStr) return new Date().toISOString();
    const ts = Date.parse(dateStr);
    return isNaN(ts) ? new Date().toISOString() : new Date(ts).toISOString();
  }
}

export const weiboSearchMonitor = new WeiboSearchMonitor();
