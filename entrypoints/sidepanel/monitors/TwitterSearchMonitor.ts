import type { TweetResult } from '../types/search';
import { buildTwitterSearchUrl } from '../utils/twitterApi';

const BEARER_TOKEN =
  'AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA';

export class TwitterSearchMonitor {
  async searchByKeyword(keyword: string, count = 20): Promise<TweetResult[]> {
    const stored = await browser.storage.local.get(['twitterTransactionId', 'twitterSearchEndpointId']);
    if (!stored.twitterTransactionId || !stored.twitterSearchEndpointId) {
      throw new Error('Twitter SearchTimeline 凭证未捕获，请先在 x.com 执行一次搜索');
    }

    const url = buildTwitterSearchUrl(keyword, count, stored.twitterSearchEndpointId as string);
    const response = await this.makeRequest(url, stored.twitterTransactionId as string | undefined);
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Twitter Search API error: ${response.status}${errorText ? ` ${errorText}` : ''}`);
    }

    const data = await response.json();
    return this.parseResults(data);
  }

  private async makeRequest(url: string, transactionId?: string): Promise<Response> {
    const xCookies = await browser.cookies.getAll({ domain: '.x.com' });
    const twCookies = await browser.cookies.getAll({ domain: '.twitter.com' });
    const allCookies = [...xCookies, ...twCookies];
    const csrfToken = allCookies.find((c) => c.name === 'ct0')?.value;

    const headers: HeadersInit = {
      Accept: '*/*',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      Authorization: `Bearer ${BEARER_TOKEN}`,
      'x-twitter-active-user': 'yes',
      'x-twitter-client-language': 'zh-cn',
      'x-twitter-auth-type': 'OAuth2Session',
    };
    if (csrfToken) headers['x-csrf-token'] = csrfToken;
    if (transactionId) headers['x-client-transaction-id'] = transactionId;

    return fetch(url, { method: 'GET', headers, credentials: 'include' });
  }

  // 解析搜索结果，逻辑对应 Python 的 parse_x_json
  private parseResults(data: any): TweetResult[] {
    try {
      const instructions =
        data?.data?.search_by_raw_query?.search_timeline?.timeline?.instructions ?? [];
      const addEntries = instructions.find((i: any) => i.type === 'TimelineAddEntries');
      const entries: any[] = addEntries?.entries ?? [];
      const results: TweetResult[] = [];

      for (const entry of entries) {
        if (!entry.entryId?.startsWith('tweet-')) continue;
        try {
          let node = entry.content?.itemContent?.tweet_results?.result;
          if (!node) continue;
          if (node.__typename === 'TweetWithVisibilityResults') node = node.tweet;

          const legacy = node?.legacy;
          if (!legacy) continue;

          const userResult = node?.core?.user_results?.result;
          const userCore = userResult?.core ?? userResult?.legacy ?? {};
          const avatar =
            userResult?.avatar?.image_url ??
            userResult?.legacy?.profile_image_url_https ??
            '';

          // 提取媒体
          const media: TweetResult['media'] = [];
          for (const m of legacy.extended_entities?.media ?? []) {
            if (m.type === 'photo') {
              media.push({ type: 'photo', url: m.media_url_https });
            } else if (m.type === 'video' || m.type === 'animated_gif') {
              const best = (m.video_info?.variants ?? [])
                .filter((v: any) => v.content_type === 'video/mp4')
                .sort((a: any, b: any) => (b.bitrate ?? 0) - (a.bitrate ?? 0))[0];
              const url = best?.url ?? m.media_url_https ?? '';
              if (url) media.push({ type: 'video', url });
            }
          }

          results.push({
            id: legacy.id_str,
            text: legacy.full_text ?? '',
            created_at: legacy.created_at,
            author: {
              name: userCore.name ?? '',
              handle: userCore.screen_name ?? '',
              avatar,
            },
            stats: {
              likes: legacy.favorite_count ?? 0,
              retweets: legacy.retweet_count ?? 0,
              replies: legacy.reply_count ?? 0,
              views: node.views?.count ?? '0',
            },
            media,
            link: `https://x.com/${userCore.screen_name ?? ''}/status/${legacy.id_str}`,
          });
        } catch {
          continue;
        }
      }
      return results;
    } catch (error) {
      console.error('Parse search results error:', error);
      return [];
    }
  }
}

export const twitterSearchMonitor = new TwitterSearchMonitor();
