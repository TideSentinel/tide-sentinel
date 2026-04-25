// Twitter GraphQL API 配置
export const TWITTER_API_CONFIG = {
  baseUrl: 'https://x.com/i/api/graphql',
  endpoints: {
    userTweets: 'wT8i2qE28DUVZVVW5Q3P9g/UserTweets',
    userByScreenName: 'pLsOiyHJ1eFwPJlNmLp4Bg/UserByScreenName',
    searchTimeline: 'OFvapAUD5xrCWn9xcD0A6A/SearchTimeline',
  },
  features: {
    rweb_video_screen_enabled: false,
    profile_label_improvements_pcf_label_in_post_enabled: true,
    responsive_web_graphql_timeline_navigation_enabled: true,
    responsive_web_graphql_skip_user_profile_image_extensions_enabled: false,
    communities_web_enable_tweet_community_results_fetch: true,
    responsive_web_edit_tweet_api_enabled: true,
    graphql_is_translatable_rweb_tweet_is_translatable_enabled: true,
    view_counts_everywhere_api_enabled: true,
    longform_notetweets_consumption_enabled: true,
    responsive_web_twitter_article_tweet_consumption_enabled: true,
    tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled: true,
    longform_notetweets_rich_text_read_enabled: true,
    responsive_web_enhance_cards_enabled: false,
  },
};

// 构建 Twitter API URL
export function buildTwitterApiUrl(
  endpoint: string,
  variables: Record<string, any>,
  features?: Record<string, any>
): string {
  const url = new URL(`${TWITTER_API_CONFIG.baseUrl}/${endpoint}`);
  url.searchParams.set('variables', JSON.stringify(variables));
  url.searchParams.set('features', JSON.stringify(features || TWITTER_API_CONFIG.features));
  return url.toString();
}

// 从推文数据中提取文本
export function extractTweetText(tweet: any): string {
  const legacy = tweet.legacy || {};
  return legacy.full_text || legacy.text || '';
}

// 从推文数据中提取媒体
export function extractTweetMedia(tweet: any): string[] {
  const legacy = tweet.legacy || {};
  const entities = legacy.entities || {};
  const media = entities.media || [];
  return media.map((m: any) => m.media_url_https).filter(Boolean);
}

// 获取推文 URL
export function getTweetUrl(username: string, tweetId: string): string {
  return `https://twitter.com/${username}/status/${tweetId}`;
}

// SearchTimeline 专用 features
export const TWITTER_SEARCH_FEATURES = {
  rweb_video_screen_enabled: false,
  profile_label_improvements_pcf_label_in_post_enabled: true,
  responsive_web_graphql_timeline_navigation_enabled: true,
  responsive_web_graphql_skip_user_profile_image_extensions_enabled: false,
  premium_content_api_read_enabled: false,
  communities_web_enable_tweet_community_results_fetch: true,
  c9s_tweet_anatomy_moderator_badge_enabled: true,
  responsive_web_grok_analyze_post_followups_enabled: true,
  responsive_web_grok_share_attachment_enabled: true,
  articles_preview_enabled: true,
  responsive_web_edit_tweet_api_enabled: true,
  graphql_is_translatable_rweb_tweet_is_translatable_enabled: true,
  view_counts_everywhere_api_enabled: true,
  longform_notetweets_consumption_enabled: true,
  responsive_web_twitter_article_tweet_consumption_enabled: true,
  tweet_awards_web_tipping_enabled: false,
  freedom_of_speech_not_reach_fetch_enabled: true,
  standardized_nudges_misinfo: true,
  tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled: true,
  longform_notetweets_rich_text_read_enabled: true,
  longform_notetweets_inline_media_enabled: false,
  responsive_web_enhance_cards_enabled: false,
};

// 构建搜索 URL
export function buildTwitterSearchUrl(query: string, count: number = 20, endpointId?: string): string {
  const endpoint = endpointId
    ? `${endpointId}/SearchTimeline`
    : TWITTER_API_CONFIG.endpoints.searchTimeline;
  const variables = {
    rawQuery: query,
    count,
    querySource: 'typed_query',
    product: 'Top',
    withGrokTranslatedBio: false,
  };
  const url = new URL(`${TWITTER_API_CONFIG.baseUrl}/${endpoint}`);
  url.searchParams.set('variables', JSON.stringify(variables));
  url.searchParams.set('features', JSON.stringify(TWITTER_SEARCH_FEATURES));
  return url.toString();
}
