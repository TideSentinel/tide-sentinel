import type { ToutiaoNewsResult } from '../types/search';

interface ToutiaoArticleData {
  title?: string;
  source?: string;
  publish_time?: string | number;
  article_url?: string;
  abstract?: string;
  image_url?: string;
  image_list?: Array<{ url?: string }>;
  has_video?: boolean;
}

interface ToutiaoCardPayload {
  data?: ToutiaoArticleData;
}

export class ToutiaoSearchMonitor {
  async checkReadyStatus(): Promise<boolean> {
    try {
      const cookies = await this.getCookies();
      return cookies.some((cookie) => ['tt_webid', 'ttwid'].includes(cookie.name));
    } catch {
      return false;
    }
  }

  async searchByKeyword(keyword: string, maxPages = 2): Promise<ToutiaoNewsResult[]> {
    try {
      const isReady = await this.checkReadyStatus();
      if (!isReady) {
        console.error('今日头条 Cookie 不可用，未在当前浏览器中读取到 toutiao.com 相关 Cookie');
        return [];
      }

      const results: ToutiaoNewsResult[] = [];
      const seenIds = new Set<string>();

      for (let page = 0; page < maxPages; page += 1) {
        const url = this.buildUrl(keyword, page);
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          },
          signal: AbortSignal.timeout(15000),
        });

        if (!response.ok) {
          throw new Error(`今日头条搜索失败: ${response.status}`);
        }

        const html = await response.text();
        const pageResults = this.parsePage(html);
        const freshItems = pageResults.filter((item) => {
          if (seenIds.has(item.id)) {
            return false;
          }

          seenIds.add(item.id);
          return true;
        });

        results.push(...freshItems);

        if (pageResults.length === 0) {
          break;
        }
      }

      return results;
    } catch (error) {
      console.error('Toutiao search failed:', error);
      return [];
    }
  }

  private buildUrl(keyword: string, page: number): string {
    const params = new URLSearchParams({
      dvpf: 'pc',
      enable_druid_v2: '1',
      keyword,
      source: 'search_subtab_switch',
      pd: 'information',
      action_type: 'search_subtab_switch',
      page_num: String(page),
      from: 'news',
    });

    return `https://so.toutiao.com/search?${params.toString()}`;
  }

  private parsePage(html: string): ToutiaoNewsResult[] {
    const scriptRegex = /<script[^>]*data-druid-card-data-id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/g;
    const matches = Array.from(html.matchAll(scriptRegex));

    return matches
      .map((match) => this.parseScriptCard(match[1] ?? '', match[2] ?? ''))
      .filter(Boolean) as ToutiaoNewsResult[];
  }

  private parseScriptCard(cardId: string, rawText: string): ToutiaoNewsResult | null {
    const rawContent = rawText.trim();

    if (!rawContent) {
      return null;
    }

    try {
      const decoded = this.decodeHtml(rawContent).replace(/[\x00-\x1F\x7F]/g, '');
      const payload = JSON.parse(decoded) as ToutiaoCardPayload;
      const article = payload.data ?? {};
      const title = article.title?.trim();

      if (!title || title === 'N/A') {
        return null;
      }

      const images = (article.image_list ?? [])
        .map((image) => image.url?.trim() ?? '')
        .filter(Boolean);

      if (images.length === 0 && article.image_url?.trim()) {
        images.push(article.image_url.trim());
      }

      const link = article.article_url?.trim() ?? '';
      const createdAt = this.formatTimestamp(article.publish_time);

      return {
        id: cardId || `${link}-${title}`,
        title,
        source: article.source?.trim() || '未知',
        abstract: article.abstract?.trim() || '无摘要',
        created_at: createdAt,
        images,
        hasVideo: Boolean(article.has_video),
        link,
      };
    } catch {
      return null;
    }
  }

  private decodeHtml(value: string): string {
    return value
      .replace(/&quot;/g, '"')
      .replace(/&#34;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
  }

  private formatTimestamp(value?: string | number): string {
    if (!value) {
      return new Date().toISOString();
    }

    const numeric = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(numeric) && numeric > 0) {
      const millis = numeric > 10_000_000_000 ? numeric : numeric * 1000;
      return new Date(millis).toISOString();
    }

    const parsed = Date.parse(String(value));
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString();
    }

    return new Date().toISOString();
  }

  private async getCookies() {
    const [rootCookies, parentCookies, siteCookies, wwwCookies] = await Promise.all([
      browser.cookies.getAll({ domain: 'toutiao.com' }),
      browser.cookies.getAll({ domain: '.toutiao.com' }),
      browser.cookies.getAll({ domain: 'so.toutiao.com' }),
      browser.cookies.getAll({ domain: 'www.toutiao.com' }),
    ]);

    return [...rootCookies, ...parentCookies, ...siteCookies, ...wwwCookies];
  }
}

export const toutiaoSearchMonitor = new ToutiaoSearchMonitor();
