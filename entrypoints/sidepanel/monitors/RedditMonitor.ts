import type { AccountPost, PlatformMonitor } from '../types/monitor';

interface RedditSubredditChild {
  data?: {
    id?: string;
    title?: string;
    selftext?: string;
    author?: string;
    permalink?: string;
    score?: number;
    num_comments?: number;
    link_flair_text?: string;
    created_utc?: number;
    is_video?: boolean;
    is_gallery?: boolean;
    url?: string;
    media?: {
      reddit_video?: {
        fallback_url?: string;
      };
    };
    gallery_data?: {
      items?: Array<{ media_id?: string }>;
    };
    media_metadata?: Record<string, { s?: { u?: string; gif?: string } }>;
    post_hint?: string;
  };
}

export class RedditMonitor implements PlatformMonitor {
  platform = 'reddit';

  async fetchPosts(subreddit: string, limit = 10): Promise<AccountPost[]> {
    try {
      const isReady = await this.checkLoginStatus();
      if (!isReady) {
        throw new Error('请先登录 Reddit');
      }

      const response = await fetch(this.buildUrl(subreddit, limit), {
        method: 'GET',
        headers: this.buildHeaders(),
        credentials: 'include',
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) {
        throw new Error(`Reddit 社区接口返回 ${response.status}`);
      }

      const data = await response.json();
      const posts = Array.isArray(data?.data?.children) ? data.data.children as RedditSubredditChild[] : [];

      return posts
        .map((post) => this.parsePost(post, subreddit))
        .filter(Boolean) as AccountPost[];
    } catch (error) {
      console.error('[Reddit] fetchPosts 失败:', error);
      return [];
    }
  }

  async validateAccount(subreddit: string): Promise<boolean> {
    try {
      const isReady = await this.checkLoginStatus();
      if (!isReady) {
        return false;
      }

      const response = await fetch(this.buildUrl(subreddit, 1), {
        method: 'GET',
        headers: this.buildHeaders(),
        credentials: 'include',
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return false;
      }

      const data = await response.json();
      return Array.isArray(data?.data?.children);
    } catch {
      return false;
    }
  }

  async checkLoginStatus(): Promise<boolean> {
    try {
      const cookies = await this.getCookies();
      return cookies.length > 0;
    } catch (error) {
      console.error('[Reddit] 检查登录状态失败:', error);
      return false;
    }
  }

  private buildUrl(subreddit: string, limit: number): string {
    return `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/new.json?limit=${limit}`;
  }

  private buildHeaders(): HeadersInit {
    return {
      Accept: 'application/json, text/plain, */*',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    };
  }

  private parsePost(post: RedditSubredditChild, subreddit: string): AccountPost | null {
    const p = post.data;
    if (!p?.id || !p.title || !p.permalink) {
      return null;
    }

    const mediaUrls = this.parseMedia(p);
    const content = p.selftext?.trim() || '[无文字内容]';

    return {
      id: p.id,
      platform: 'reddit',
      accountId: subreddit,
      accountName: `r/${subreddit}`,
      content: `${p.title}\n${content}`.trim(),
      url: `https://www.reddit.com${p.permalink}`,
      timestamp: p.created_utc ? new Date(p.created_utc * 1000).toISOString() : new Date().toISOString(),
      mediaUrls,
      likes: Number(p.score || 0),
      comments: Number(p.num_comments || 0),
      authorName: p.author || 'unknown',
      targetType: p.post_hint || 'post',
      actionLabel: p.link_flair_text || '',
    };
  }

  private parseMedia(p: NonNullable<RedditSubredditChild['data']>): string[] {
    const mediaLinks: string[] = [];

    if (p.is_video) {
      const videoUrl = p.media?.reddit_video?.fallback_url;
      if (videoUrl) {
        mediaLinks.push(videoUrl);
      }
      return mediaLinks;
    }

    if (p.is_gallery) {
      const items = p.gallery_data?.items || [];
      const metadata = p.media_metadata || {};
      for (const item of items) {
        const mediaId = item.media_id;
        if (!mediaId || !metadata[mediaId]?.s) {
          continue;
        }

        const imageUrl = metadata[mediaId].s?.u || metadata[mediaId].s?.gif;
        if (imageUrl) {
          mediaLinks.push(imageUrl.replace(/&amp;/g, '&'));
        }
      }
      return mediaLinks;
    }

    const url = p.url || '';
    if (url && !url.startsWith('https://www.reddit.com/r/')) {
      mediaLinks.push(url);
    }

    return mediaLinks;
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
