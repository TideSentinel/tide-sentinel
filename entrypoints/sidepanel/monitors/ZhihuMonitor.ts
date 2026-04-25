import type { AccountPost, PlatformMonitor } from '../types/monitor';

interface ZhihuActivity {
  actor?: {
    name?: string;
    avatar_url?: string;
  };
  target?: {
    id?: string | number;
    type?: string;
    title?: string;
    url?: string;
    content?: string;
    excerpt?: string;
    excerpt_new?: string;
    preview_text?: string;
    updated_time?: number;
    created_time?: number;
    updated?: number;
    voteup_count?: number;
    reaction_count?: number;
    comment_count?: number;
    image_url?: string;
    thumbnail?: string;
    author?: {
      name?: string;
    };
    question?: {
      id?: string | number;
      title?: string;
    };
  };
  action_text?: string;
  verb?: string;
  created_time?: number;
}

interface ZhihuActivitiesResponse {
  data?: ZhihuActivity[];
  paging?: {
    next?: string;
    is_end?: boolean;
  };
}

export class ZhihuMonitor implements PlatformMonitor {
  platform = 'zhihu';
  private readonly defaultPagesToFetch = 2;

  async fetchPosts(accountId: string, limit = 20): Promise<AccountPost[]> {
    try {
      const isLoggedIn = await this.checkLoginStatus();
      if (!isLoggedIn) {
        throw new Error('请先登录知乎');
      }

      const pageSize = Math.min(Math.max(limit, 20), 20);
      let nextUrl = this.buildActivitiesUrl(accountId, pageSize);
      let page = 0;
      const maxPages = this.defaultPagesToFetch;
      const posts: AccountPost[] = [];
      const seenIds = new Set<string>();

      while (nextUrl && page < maxPages) {
        const response = await fetch(nextUrl, {
          method: 'GET',
          headers: this.buildHeaders(),
          credentials: 'include',
          signal: AbortSignal.timeout(15000),
        });

        if (!response.ok) {
          throw new Error(`知乎动态接口返回 ${response.status}`);
        }

        const payload = (await response.json()) as ZhihuActivitiesResponse;
        const activities = Array.isArray(payload.data) ? payload.data : [];

        for (const item of activities) {
          const parsed = this.parseActivity(item, accountId);
          if (!parsed || seenIds.has(parsed.id)) {
            continue;
          }

          seenIds.add(parsed.id);
          posts.push(parsed);
        }

        if (payload.paging?.is_end || !payload.paging?.next) {
          break;
        }

        nextUrl = payload.paging.next;
        page += 1;
      }

      return posts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (error) {
      console.error('[Zhihu] fetchPosts 失败:', error);
      return [];
    }
  }

  async validateAccount(accountId: string): Promise<boolean> {
    try {
      const isLoggedIn = await this.checkLoginStatus();
      if (!isLoggedIn) {
        return false;
      }

      const response = await fetch(this.buildActivitiesUrl(accountId, 1), {
        method: 'GET',
        headers: this.buildHeaders(),
        credentials: 'include',
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return false;
      }

      const data = (await response.json()) as ZhihuActivitiesResponse;
      return Array.isArray(data.data);
    } catch {
      return false;
    }
  }

  async checkLoginStatus(): Promise<boolean> {
    try {
      const cookies = await this.getCookies();
      return cookies.length > 0;
    } catch (error) {
      console.error('[Zhihu] 检查登录状态失败:', error);
      return false;
    }
  }

  private buildActivitiesUrl(accountId: string, limit: number): string {
    const params = new URLSearchParams({ limit: String(limit) });
    return `https://www.zhihu.com/api/v3/moments/${encodeURIComponent(accountId)}/activities?${params.toString()}`;
  }

  private buildHeaders(): HeadersInit {
    return {
      'Accept': 'application/json, text/plain, */*',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    };
  }

  private parseActivity(item: ZhihuActivity, accountId: string): AccountPost | null {
    const target = item.target ?? {};
    const actor = item.actor ?? {};
    const question = target.question ?? {};
    const targetType = target.type ?? 'unknown';
    const createdTime = item.created_time || target.updated_time || target.created_time || target.updated;

    let title = '';
    if (targetType === 'answer') {
      title = question.title || '回答';
    } else if (targetType === 'article') {
      title = target.title || '文章';
    } else if (targetType === 'pin') {
      title = '想法';
    } else {
      title = target.title || question.title || item.action_text || item.verb || '动态';
    }

    const content = this.extractSummary(target);
    const mediaUrl = target.thumbnail || target.image_url || '';
    const contentParts = [this.cleanText(title), content].filter((part, index, list) => part && list.indexOf(part) === index);

    return {
      id: String(target.id || `${accountId}-${createdTime || Date.now()}`),
      platform: 'zhihu',
      accountId,
      accountName: actor.name || accountId,
      actorName: actor.name || '未知用户',
      accountAvatar: actor.avatar_url || '',
      actionLabel: item.action_text || item.verb || '进行了动态',
      targetType,
      authorName: target.author?.name || '未知作者',
      questionTitle: this.cleanText(question.title),
      content: contentParts.join('\n').trim(),
      url: this.buildTargetUrl(targetType, target.id, question.id, target.url),
      timestamp: this.formatTimestamp(createdTime),
      mediaUrls: mediaUrl ? [mediaUrl] : [],
      likes: Number(target.voteup_count || target.reaction_count || 0),
      comments: Number(target.comment_count || 0),
    };
  }

  private buildTargetUrl(targetType: string, targetId?: string | number, questionId?: string | number, fallbackUrl?: string): string {
    if (targetType === 'answer' && questionId && targetId) {
      return `https://www.zhihu.com/question/${questionId}/answer/${targetId}`;
    }

    if (targetType === 'article' && targetId) {
      return `https://zhuanlan.zhihu.com/p/${targetId}`;
    }

    if (targetType === 'pin' && targetId) {
      return `https://www.zhihu.com/pin/${targetId}`;
    }

    return fallbackUrl || (targetId ? `https://www.zhihu.com/${targetType}/${targetId}` : '');
  }

  private extractSummary(target: ZhihuActivity['target']): string {
    const summary = (
      this.cleanText(target?.excerpt_new)
      || this.cleanText(target?.excerpt)
      || this.cleanText(target?.content)
      || this.cleanText(target?.preview_text)
    );

    return summary || '';
  }

  private cleanText(value: unknown): string {
    if (value == null) return '';
    if (Array.isArray(value)) {
      return value.map((item) => this.cleanText(item)).filter(Boolean).join(' ');
    }
    if (typeof value === 'object') {
      const record = value as Record<string, unknown>;
      const preferredKeys = ['title', 'own_text', 'content', 'excerpt', 'text'];
      return preferredKeys.map((key) => this.cleanText(record[key])).filter(Boolean).join(' ');
    }

    return String(value)
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private formatTimestamp(timestamp?: number): string {
    if (!timestamp) {
      return new Date().toISOString();
    }

    return new Date(Number(timestamp) * 1000).toISOString();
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
