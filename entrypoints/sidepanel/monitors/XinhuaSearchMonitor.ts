import type { XinhuaNewsResult } from '../types/search';

interface XinhuaApiResultItem {
  title?: string;
  url?: string;
  imgUrl?: string;
  pubtime?: string;
  docid?: string;
  des?: string | null;
}

export class XinhuaSearchMonitor {
  async searchByKeyword(keyword: string, count = 20): Promise<XinhuaNewsResult[]> {
    try {
      const url = this.buildUrl(keyword);
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/plain, */*',
        },
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) {
        throw new Error(`新华网搜索失败: ${response.status}`);
      }

      const data = await response.json();
      return this.parseResults(data, count);
    } catch (error) {
      console.error('Xinhua search failed:', error);
      return [];
    }
  }

  private buildUrl(keyword: string): string {
    const params = new URLSearchParams({
      lang: 'cn',
      curPage: '1',
      searchFields: '1',
      sortField: '0',
      keyword,
    });

    return `https://so.news.cn/getNews?${params.toString()}`;
  }

  private parseResults(data: unknown, count: number): XinhuaNewsResult[] {
    const results = Array.isArray((data as { content?: { results?: unknown[] } })?.content?.results)
      ? (data as { content: { results: XinhuaApiResultItem[] } }).content.results
      : [];

    return results
      .map((item, index) => this.parseItem(item, index))
      .filter(Boolean)
      .slice(0, count) as XinhuaNewsResult[];
  }

  private parseItem(item: XinhuaApiResultItem, index: number): XinhuaNewsResult | null {
    const link = item.url?.trim();
    if (!link) {
      return null;
    }

    const title = (item.title ?? '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim();

    const createdAt = this.parseTimestamp(item.pubtime);
    const fallbackId = `${link}-${createdAt}-${index}`;
    const description = (item.des ?? '').trim() || '无介绍';

    return {
      id: item.docid?.toString() ?? fallbackId,
      title,
      created_at: createdAt,
      publishedAt: item.pubtime?.trim() || '未知时间',
      description,
      image: item.imgUrl?.trim() || '',
      link,
    };
  }

  private parseTimestamp(value?: string): string {
    if (!value) {
      return new Date().toISOString();
    }

    const normalized = value.trim();
    const timestamp = Date.parse(normalized);
    if (!Number.isNaN(timestamp)) {
      return new Date(timestamp).toISOString();
    }

    const digits = Number(normalized);
    if (Number.isFinite(digits) && digits > 0) {
      const millis = digits > 1_000_000_000_000 ? digits : digits * 1000;
      return new Date(millis).toISOString();
    }

    return new Date().toISOString();
  }
}

export const xinhuaSearchMonitor = new XinhuaSearchMonitor();
