import type { PlatformMonitor, AccountPost } from "../types/monitor";
import {
  buildTwitterApiUrl,
  extractTweetText,
  extractTweetMedia,
  getTweetUrl,
  TWITTER_API_CONFIG,
} from "../utils/twitterApi";

// Twitter/X 监控器
export class TwitterMonitor implements PlatformMonitor {
  platform = "twitter";

  async fetchPosts(
    accountId: string,
    limit: number = 20,
  ): Promise<AccountPost[]> {
    try {
      // 检查登录状态
      const isLoggedIn = await this.checkLoginStatus();
      if (!isLoggedIn) {
        throw new Error("请先登录 Twitter");
      }

      // accountId 现在是 screen_name，需要转换为 userId
      const userId = await this.getUserIdByScreenName(accountId);

      const variables = {
        userId,
        count: limit,
        includePromotedContent: false,
        withQuickPromoteEligibilityTweetFields: true,
        withVoice: true,
      };

      const url = buildTwitterApiUrl(
        TWITTER_API_CONFIG.endpoints.userTweets,
        variables,
      );
      const response = await this.makeTwitterRequest(url);

      if (!response.ok) {
        console.error(
          "Twitter API error:",
          response.status,
          await response.text(),
        );
        return [];
      }

      const data = await response.json();
      return this.parseTweets(data, accountId);
    } catch (error) {
      console.error("Twitter fetch error:", error);
      return [];
    }
  }

  async validateAccount(accountId: string): Promise<boolean> {
    try {
      console.log("=== 开始验证账号 ===", accountId);

      // 先检查登录状态
      const isLoggedIn = await this.checkLoginStatus();
      console.log("登录状态检查结果:", isLoggedIn);

      if (!isLoggedIn) {
        console.error("未登录 Twitter");
        return false;
      }

      // accountId 是 screen_name，尝试获取用户信息
      console.log("尝试获取用户 ID...");
      const userId = await this.getUserIdByScreenName(accountId);
      console.log("获取到的用户 ID:", userId);

      return userId !== null;
    } catch (error) {
      console.error("验证账号失败:", error);
      return false;
    }
  }

  // Check Login
  async checkLoginStatus(): Promise<boolean> {
    try {
      console.log("=== 检查 Twitter 登录状态 ===");

      // 通过实际调用 API 来验证登录状态
      const testUrl = buildTwitterApiUrl(
        TWITTER_API_CONFIG.endpoints.userByScreenName,
        { screen_name: "twitter", withGrokTranslatedBio: false },
      );

      // 不抛出错误，即使没有认证信息也继续请求
      const response = await this.makeTwitterRequest(testUrl, false);
      console.log("登录检测 API 响应:", response.status);

      // 如果返回 401 或包含 "Invalid or expired token" 错误，说明未登录
      if (response.status === 401) {
        console.log("❌ Twitter 未登录: 401 Unauthorized");
        return false;
      }

      if (response.ok) {
        const data = await response.json();
        console.log("登录检测响应数据:", data);

        // 检查是否有错误信息
        if (data.errors && data.errors.some((e: any) => e.code === 89)) {
          console.log("❌ Twitter 未登录: Invalid or expired token");
          return false;
        }
        // 如果有 data.user 说明登录成功
        if (data.data?.user) {
          console.log("✓ Twitter 已登录");
          return true;
        }
      }

      console.log("⚠️ Twitter 登录状态未知");
      return false;
    } catch (error) {
      console.error("检查登录状态失败:", error);
      return false;
    }
  }

  // 通过 用户名获取 UserID
  private async getUserIdByScreenName(screenName: string): Promise<string> {
    try {
      // 使用 UserByScreenName API
      const variables = {
        screen_name: screenName,
        withSafetyModeUserFields: true,
      };

      const url = buildTwitterApiUrl(
        TWITTER_API_CONFIG.endpoints.userByScreenName,
        variables
      );

      console.log("调用 UserByScreenName API:", url);

      const response = await this.makeTwitterRequest(url);
      console.log("API 响应状态:", response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          `获取用户 ID 失败 (${screenName}):`,
          response.status,
          errorText,
        );
        throw new Error(`Failed to get user ID for ${screenName}`);
      }

      const data = await response.json();
      console.log("API 响应数据:", data);

      // 尝试多个可能的路径
      const userId =
        data?.data?.user?.result?.rest_id ||
        data?.data?.user?.rest_id ||
        data?.data?.user_result_by_screen_name?.result?.rest_id;

      if (!userId) {
        console.error("响应中没有找到用户 ID，完整响应:", JSON.stringify(data, null, 2));
        throw new Error(`User not found: ${screenName}`);
      }

      console.log(`✓ 找到用户 ${screenName} 的 ID: ${userId}`);
      return userId;
    } catch (error) {
      console.error("getUserIdByScreenName 错误:", error);
      throw error;
    }
  }

  // 发起 Twitter 请求
  private async makeTwitterRequest(
    url: string,
    throwOnMissingAuth: boolean = true,
  ): Promise<Response> {
    // 同时从 x.com 和 twitter.com 获取 cookies
    const xCookies = await browser.cookies.getAll({ domain: ".x.com" });
    const twitterCookies = await browser.cookies.getAll({
      domain: ".twitter.com",
    });
    const allCookies = [...xCookies, ...twitterCookies];
    console.log(xCookies);
    console.log(allCookies);

    console.log(
      "所有 cookies:",
      allCookies.map((c) => ({
        name: c.name,
        domain: c.domain,
        value: c.value.substring(0, 20) + "...",
      })),
    );

    const authToken = allCookies.find((c) => c.name === "auth_token")?.value;
    const csrfToken = allCookies.find((c) => c.name === "ct0")?.value;

    // 尝试从 cookies 中获取 Authorization (Bearer token)
    // Twitter 网页版会在 cookies 中存储 bearer token 或者我们需要从其他 cookie 中提取
    let bearerToken =
      "AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA";

    console.log("获取到的认证信息:", {
      hasAuthToken: !!authToken,
      hasCsrfToken: !!csrfToken,
      hasBearerToken: !!bearerToken,
      cookieCount: allCookies.length,
      url: url.substring(0, 50) + "...",
    });

    if ((!authToken || !csrfToken) && throwOnMissingAuth) {
      throw new Error("未登录 Twitter，请先在浏览器中登录 x.com");
    }

    const headers: HeadersInit = {
      Accept: "*/*",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      "Content-Type": "application/json",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "x-twitter-active-user": "yes",
      "x-twitter-client-language": "zh-cn",
      "x-twitter-auth-type": "OAuth2Session",
    };

    // 使用用户的 Bearer token
    if (bearerToken) {
      headers["Authorization"] = `Bearer ${bearerToken}`;
    }

    // 添加 CSRF token
    if (csrfToken) {
      headers["x-csrf-token"] = csrfToken;
    }

    return fetch(url, {
      method: "GET",
      headers,
      credentials: "include",
    });
  }

  // private parseTweets(data: any, accountId: string): AccountPost[] {
  //   const posts: AccountPost[] = [];

  //   try {
  //     const instructions = data?.data?.user?.result?.timeline_v2?.timeline?.instructions || [];

  //     for (const instruction of instructions) {
  //       if (instruction.type === 'TimelineAddEntries') {
  //         const entries = instruction.entries || [];

  //         for (const entry of entries) {
  //           if (entry.entryId?.startsWith('tweet-')) {
  //             const tweetResult = entry.content?.itemContent?.tweet_results?.result;
  //             if (!tweetResult) continue;

  //             const tweet = tweetResult.legacy || tweetResult;
  //             const user = tweetResult.core?.user_results?.result?.legacy || {};

  //             const tweetId = tweet.id_str || tweet.rest_id;
  //             const username = user.screen_name || accountId;

  //             posts.push({
  //               id: tweetId,
  //               platform: 'twitter',
  //               accountId,
  //               accountName: user.name || username,
  //               content: extractTweetText(tweetResult),
  //               url: getTweetUrl(username, tweetId),
  //               timestamp: new Date(tweet.created_at).toISOString(),
  //               mediaUrls: extractTweetMedia(tweetResult),
  //               likes: tweet.favorite_count,
  //               retweets: tweet.retweet_count,
  //             });
  //           }
  //         }
  //       }
  //     }
  //   } catch (error) {
  //     console.error('Error parsing tweets:', error);
  //   }

  //   return posts;
  // }

  private parseTweets(data: any, accountId: string): AccountPost[] {
    const posts: AccountPost[] = [];

    try {
      // 路径适配 Python 逻辑: data.data.user.result.timeline.timeline.instructions
      // 注意：有些版本是 timeline_v2，这里做了兼容处理
      const timeline =
        data?.data?.user?.result?.timeline?.timeline ||
        data?.data?.user?.result?.timeline_v2?.timeline;
      const instructions = timeline?.instructions || [];

      // 找到最后一个 TimelineAddEntries (通常包含实际推文列表)
      const addEntries = instructions.find(
        (inst: any) => inst.type === "TimelineAddEntries",
      );
      const entries = addEntries?.entries || [];

      for (const entry of entries) {
        // 过滤掉非推文条目
        if (
          !entry.entryId?.startsWith("tweet-") &&
          !entry.entryId?.startsWith("item-")
        )
          continue;

        let result = entry.content?.itemContent?.tweet_results?.result;
        if (!result) continue;

        // 1. 处理 TweetWithVisibilityResults 包装层
        if (result.__typename === "TweetWithVisibilityResults") {
          result = result.tweet;
        }

        // 2. 基础数据准备
        const legacy = result?.legacy;
        if (!legacy) continue;

        // 3. 提取推文文本 (优先处理 note_tweet 长推文)
        let content = legacy.full_text || "";
        const noteTweet = result?.note_tweet?.note_tweet_results?.result;
        if (noteTweet?.text) {
          content = noteTweet.text;
        }

        // 4. 提取媒体内容 (视频/图片)
        const mediaUrls: string[] = [];
        const mediaEntries = legacy.entities?.media || [];
        const extendedMedia = legacy.extended_entities?.media || [];

        // 合并处理所有媒体，优先从 extended_entities 获取完整数据
        [...extendedMedia].forEach((m: any) => {
          if (m.video_info) {
            // 获取分辨率最高的视频 (variants 最后一位通常是最高码率)
            const variants = m.video_info.variants || [];
            const bestVideo = variants
              .filter((v: any) => v.content_type === "video/mp4")
              .pop();
            if (bestVideo) mediaUrls.push(bestVideo.url);
          } else if (m.media_url_https) {
            mediaUrls.push(m.media_url_https);
          }
        });

        // 5. 处理引用推文 (Quoted Tweet)
        let quotedStatus = null;
        const quotedResult = result?.quoted_status_result?.result;
        if (quotedResult) {
          // 如果引用推文也有包装层
          const quotedData =
            quotedResult.__typename === "TweetWithVisibilityResults"
              ? quotedResult.tweet
              : quotedResult;
          quotedStatus = {
            id: quotedData.legacy?.id_str,
            text:
              quotedData.note_tweet?.note_tweet_results?.result?.text ||
              quotedData.legacy?.full_text,
            user: quotedData.core?.user_results?.result?.legacy?.screen_name,
          };
        }

        // 6. 构建最终对象
        const user = result.core?.user_results?.result?.legacy || {};

        posts.push({
          id: legacy.id_str,
          platform: "twitter",
          accountId,
          accountName: user.name || accountId,
          content: content,
          url: `https://x.com/${user.screen_name || accountId}/status/${legacy.id_str}`,
          timestamp: new Date(legacy.created_at).toISOString(),
          mediaUrls: mediaUrls,
          likes: legacy.favorite_count || 0,
          retweets: legacy.retweet_count || 0,
          // 如果你的接口支持，可以把引用推文信息也塞进去
          // quotedTweet: quotedStatus
        });
      }
    } catch (error) {
      console.error("解析推文过程中发生错误:", error);
    }

    // 按时间倒序排列
    return posts.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }
}
