import type { RedditSearchResult } from '../types/search';

interface RedditListingChild {
  data?: {
    id?: string;
    title?: string;
    author?: string;
    subreddit_name_prefixed?: string;
    created_utc?: number;
    permalink?: string;
    score?: number;
    num_comments?: number;
    link_flair_text?: string;
    post_hint?: string;
    is_video?: boolean;
    is_self?: boolean;
    url?: string;
    selftext?: string;
    media?: {
      reddit_video?: {
        fallback_url?: string;
      };
    };
  };
}

export class RedditSearchMonitor {
  async checkReadyStatus(): Promise<boolean> {
    try {
      const cookies = await this.getCookies();
      return cookies.length > 0;
    } catch {
      return false;
    }
  }

  async searchByKeyword(keyword: string, limit = 30): Promise<RedditSearchResult[]> {
    try {
      const response = await fetch(this.buildUrl(keyword, limit), {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/plain, */*',
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36',
        },
        credentials: 'include',
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) {
        throw new Error(`Reddit 搜索失败: ${response.status}`);
      }

      const data = await response.json();
      const posts = Array.isArray(data?.data?.children) ? data.data.children as RedditListingChild[] : [];
      return posts.map((post) => this.parsePost(post)).filter(Boolean) as RedditSearchResult[];
    } catch (error) {
      console.error('Reddit search failed:', error);
      return [];
    }
  }

  private buildUrl(keyword: string, limit: number): string {
    const params = new URLSearchParams({
      q: keyword,
      sort: 'new',
      t: 'all',
      include_over_18: 'on',
      limit: String(limit),
    });

    return `https://www.reddit.com/search.json?${params.toString()}`;
  }

  private parsePost(post: RedditListingChild): RedditSearchResult | null {
    const p = post.data;
    if (!p?.title || !p.permalink) {
      return null;
    }

    const rawUrl = p.url || '';
    let type: RedditSearchResult['type'] = 'link/external';
    let mediaUrl = '';
    let contentPreview = '';

    if (p.is_video) {
      type = 'video';
      mediaUrl = p.media?.reddit_video?.fallback_url || '';
    } else if (p.post_hint === 'image' || /\.(jpg|jpeg|png|gif|webp)$/i.test(rawUrl)) {
      type = 'image';
      mediaUrl = rawUrl;
    } else if (p.is_self) {
      type = 'text';
      contentPreview = p.selftext ? `${p.selftext.slice(0, 100)}...` : '';
    } else {
      type = 'link/external';
      mediaUrl = rawUrl;
    }

    return {
      id: p.id || p.permalink,
      title: p.title,
      author: p.author || 'unknown',
      subreddit: p.subreddit_name_prefixed || '',
      created_at: p.created_utc ? new Date(p.created_utc * 1000).toISOString() : new Date().toISOString(),
      post_url: `https://www.reddit.com${p.permalink}`,
      score: Number(p.score || 0),
      comment_count: Number(p.num_comments || 0),
      flair: p.link_flair_text || '',
      type,
      media_url: mediaUrl,
      content_preview: contentPreview,
    };
  }

  private async getCookies() {
    const [rootCookies, parentCookies, siteCookies] = await Promise.all([
      browser.cookies.getAll({ domain: 'reddit.com' }),
      browser.cookies.getAll({ domain: '.reddit.com' }),
      browser.cookies.getAll({ domain: 'www.reddit.com' }),
    ]);

    return [...rootCookies, ...parentCookies, ...siteCookies];
  }
}

export const redditSearchMonitor = new RedditSearchMonitor();
