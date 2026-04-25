import type { DouyinPostResult } from "../types/search";

interface DouyinSearchContext {
  params: Record<string, string>;
}

const DOUYIN_SEARCH_URL =
  "https://www.douyin.com/aweme/v1/web/general/search/single/";

export class DouyinSearchMonitor {
  async checkReadyStatus(): Promise<boolean> {
    try {
      const [cookies, stored] = await Promise.all([
        browser.cookies.getAll({ domain: ".douyin.com" }),
        browser.storage.local.get("douyinSearchContext"),
      ]);

      const hasSession = cookies.some((cookie) =>
        ["sessionid", "sessionid_ss", "passport_csrf_token"].includes(
          cookie.name,
        ),
      );

      return hasSession && !!stored.douyinSearchContext;
    } catch {
      return false;
    }
  }

  async searchByKeyword(
    keyword: string,
    count = 20,
  ): Promise<DouyinPostResult[]> {
    try {
      const stored = await browser.storage.local.get("douyinSearchContext");
      const context = stored.douyinSearchContext as
        | DouyinSearchContext
        | undefined;

      if (!context?.params) {
        console.error(
          "抖音搜索上下文未捕获，请先在浏览器中打开 douyin.com 并搜索一次",
        );
        return [];
      }

      const headers = await this.buildHeaders();
      const params = this.buildParams(context.params, keyword, count);
      const url = `${DOUYIN_SEARCH_URL}?${new URLSearchParams(params).toString()}`;
      const response = await fetch(url, {
        method: "GET",
        headers,
        credentials: "include",
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) {
        throw new Error(`抖音搜索失败: ${response.status}`);
      }

      const rawText = await response.text();
      let data: any;

      try {
        data = JSON.parse(rawText);
      } catch {
        console.error("抖音返回非 JSON 响应:", rawText.slice(0, 200));
        throw new Error("抖音返回了非 JSON 内容，通常是请求头或风控校验未通过");
      }

      return this.parseResults(data);
    } catch (error) {
      console.error("Douyin search failed:", error);
      return [];
    }
  }

  private buildParams(baseParams: Record<string, string>, keyword: string, count: number) {
  const params: Record<string, string> = {
    ...baseParams,
    keyword,
    count: String(count),
    offset: '0',
    publish_time: '0',
    sort_type: '2', // 强制最新
    is_filter_search: '1',
  };

  // 关键：构造过滤字符串
  params.filter_selected = encodeURIComponent(JSON.stringify({
    sort_type: "2",
    publish_time: "0"
  }));

  // 建议移除旧的 search_id 以获取全新结果
  delete params.search_id; 

  return params;
}

  private async buildHeaders(): Promise<HeadersInit> {
    const cookies = await browser.cookies.getAll({ domain: ".douyin.com" });
    const cookieStr = cookies
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    return {
      accept: "application/json, text/plain, */*",
      "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
      "user-agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36",
      cookie: cookieStr,
    };
  }

  private parseResults(data: any): DouyinPostResult[] {
    const items = Array.isArray(data?.data) ? data.data : [];

    if (data?.search_nil_info?.search_nil_type === "verify_check") {
      console.warn(
        "抖音搜索触发 verify_check，请重新在 douyin.com 完成一次搜索以更新上下文",
      );
      return [];
    }

    return items
      .map((item: any) => this.parseItem(item))
      .filter(Boolean) as DouyinPostResult[];
  }

  private parseItem(item: any): DouyinPostResult | null {
    const aweme = item?.aweme_info;
    if (!aweme || typeof aweme !== "object") {
      return null;
    }

    const imageList = Array.isArray(aweme.images) ? aweme.images : [];
    const mediaUrls =
      imageList.length > 0
        ? imageList
            .map((image: any) => image?.url_list?.[0] ?? "")
            .filter(Boolean)
        : [aweme?.video?.play_addr?.url_list?.[0] ?? ""].filter(Boolean);

    const cover =
      aweme?.video?.cover?.url_list?.[0] ??
      aweme?.video?.dynamic_cover?.url_list?.[0] ??
      mediaUrls[0] ??
      aweme?.author?.avatar_thumb?.url_list?.[0] ??
      "";

    const rawCreateTime = Number(aweme.create_time || 0);

    return {
      id: aweme.aweme_id?.toString() ?? "",
      text: (aweme.desc ?? "无标题").replace(/\n/g, " "),
      created_at:
        rawCreateTime > 0
          ? new Date(rawCreateTime * 1000).toISOString()
          : new Date().toISOString(),
      author: {
        name: aweme?.author?.nickname ?? "未知作者",
        avatar: aweme?.author?.avatar_thumb?.url_list?.[0] ?? "",
      },
      music: {
        title: aweme?.music?.title ?? "未知音乐",
        author: aweme?.music?.author ?? "未知作者",
        url: aweme?.music?.play_url?.url_list?.[0] ?? "",
      },
      stats: {
        likes: Number(aweme?.statistics?.digg_count ?? 0),
        comments: Number(aweme?.statistics?.comment_count ?? 0),
        shares: Number(aweme?.statistics?.share_count ?? 0),
      },
      mediaType: imageList.length > 0 ? "image" : "video",
      mediaUrls,
      cover,
      link: `https://www.douyin.com/video/${aweme.aweme_id ?? ""}`,
    };
  }
}

export const douyinSearchMonitor = new DouyinSearchMonitor();
