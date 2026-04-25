import type { PlatformMonitor, AccountPost } from '../types/monitor';

/**
 * 微博监控器
 *
 * 通过用户 UID 调用微博内部 Ajax API 获取帖子列表。
 * Cookie 直接从用户浏览器的 .weibo.com 域中读取，无需手动配置。
 *
 * 权限要求（manifest）:
 * - permissions: ["cookies", "storage"]
 * - host_permissions: ["https://*.weibo.com/*"]
 */
export class WeiboMonitor implements PlatformMonitor {
  platform = 'weibo';

  async fetchPosts(uid: string, limit: number = 20): Promise<AccountPost[]> {
    try {
      const isLoggedIn = await this.checkLoginStatus();
      if (!isLoggedIn) {
        throw new Error('请先登录微博');
      }

      const pageSize = Math.min(limit, 20); // 微博每页最多约 20 条
      const data = await this.requestMymblog(uid, 1);
      const list: any[] = data?.data?.list ?? [];

      const posts: AccountPost[] = [];
      for (const post of list.slice(0, pageSize)) {
        const parsed = await this.parsePost(post, uid);
        if (parsed) posts.push(parsed);
      }

      return posts.sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
    } catch (error) {
      console.error('[Weibo] fetchPosts 失败:', error);
      return [];
    }
  }

  async validateAccount(uid: string): Promise<boolean> {
    try {
      const isLoggedIn = await this.checkLoginStatus();
      if (!isLoggedIn) return false;

      const data = await this.requestMymblog(uid, 1);
      const list: any[] = data?.data?.list ?? [];
      return list.length > 0;
    } catch {
      return false;
    }
  }

  /** 检查微博登录状态：尝试读取关键 Cookie */
  async checkLoginStatus(): Promise<boolean> {
    try {
      const cookies = await browser.cookies.getAll({ domain: '.weibo.com' });
      const sub = cookies.find(c => c.name === 'SUB');
      return !!sub?.value;
    } catch (error) {
      console.error('[Weibo] 检查登录状态失败:', error);
      return false;
    }
  }

  // ──────────────────── 私有方法 ────────────────────

  /** 请求微博 mymblog 接口 */
  private async requestMymblog(uid: string, page: number): Promise<any> {
    const url = `https://weibo.com/ajax/statuses/mymblog?uid=${encodeURIComponent(uid)}&page=${page}&feature=0`;
    const headers = await this.buildHeaders();

    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(`微博 API 返回 ${response.status}`);
    }

    return response.json();
  }

  /** 请求长文本 */
  private async requestLongText(mblogid: string): Promise<string> {
    const url = `https://weibo.com/ajax/statuses/longtext?id=${mblogid}`;
    const headers = await this.buildHeaders();

    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) return '';
    const json = await response.json();
    return json?.data?.longTextContent ?? '';
  }

  /** 构建请求头，从浏览器 Cookie 中提取必要字段 */
  private async buildHeaders(): Promise<HeadersInit> {
    const cookies = await browser.cookies.getAll({ domain: '.weibo.com' });
    const getCookie = (name: string) => cookies.find(c => c.name === name)?.value ?? '';

    const xsrfToken = getCookie('XSRF-TOKEN');
    const cookieStr = cookies.map(c => `${c.name}=${c.value}`).join('; ');

    return {
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'accept': 'application/json, text/plain, */*',
      'accept-language': 'zh-CN,zh;q=0.9',
      'referer': 'https://weibo.com/',
      'x-requested-with': 'XMLHttpRequest',
      ...(xsrfToken ? { 'x-xsrf-token': xsrfToken } : {}),
      'cookie': cookieStr,
    };
  }

  /** 解析单条帖子 */
  private async parsePost(post: any, uid: string): Promise<AccountPost | null> {
    try {
      const postId: string = post.idstr ?? post.id?.toString() ?? '';
      if (!postId) return null;

      const mblogid: string = post.mblogid ?? '';
      const user = post.user ?? {};
      const screenName: string = user.screen_name ?? uid;
      const avatar: string = user.profile_image_url ?? '';

      // 正文：长微博需要额外请求
      let text: string = post.text_raw ?? post.text ?? '';
      if (post.isLongText && mblogid) {
        try {
          const longText = await this.requestLongText(mblogid);
          if (longText) text = longText;
        } catch {
          // 长文获取失败时使用截断版本
        }
      }
      // 去除 HTML 标签（微博 text 字段有时含 <a> 等）
      text = text.replace(/<[^>]+>/g, '').trim();

      // 媒体：图片
      const picInfos: Record<string, any> = post.pic_infos ?? {};
      const picIds: string[] = post.pic_ids ?? [];
      const images: string[] = picIds
        .map(id => {
          const pic = picInfos[id];
          return (
            pic?.largest?.url ??
            pic?.original?.url ??
            pic?.large?.url ??
            ''
          );
        })
        .filter(Boolean);

      // 媒体：视频
      const videoUrl = this.extractVideoUrl(post.page_info);
      const mediaUrls: string[] = [...images, ...(videoUrl ? [videoUrl] : [])];

      // 转发原帖
      let retweetText = '';
      const retweeted = post.retweeted_status;
      if (retweeted) {
        const rtUser = retweeted.user?.screen_name ?? '';
        let rtText = retweeted.text_raw ?? retweeted.text ?? '';
        rtText = rtText.replace(/<[^>]+>/g, '').trim();

        const rtPicInfos: Record<string, any> = retweeted.pic_infos ?? {};
        const rtPicIds: string[] = retweeted.pic_ids ?? [];
        const rtImages = rtPicIds
          .map(id => {
            const pic = rtPicInfos[id];
            return pic?.largest?.url ?? pic?.original?.url ?? pic?.large?.url ?? '';
          })
          .filter(Boolean);

        const rtVideoUrl = this.extractVideoUrl(retweeted.page_info);
        if (rtImages.length > 0) mediaUrls.push(...rtImages);
        if (rtVideoUrl) mediaUrls.push(rtVideoUrl);

        retweetText = rtUser ? `// @${rtUser}: ${rtText}` : `// ${rtText}`;
      }

      const fullContent = retweetText ? `${text}\n${retweetText}` : text;

      // 时间
      const timestamp = this.parseWeiboDate(post.created_at);

      // 帖子链接
      const url = `https://weibo.com/${uid}/${mblogid || postId}`;

      return {
        id: postId,
        platform: 'weibo',
        accountId: uid,
        accountName: screenName,
        accountAvatar: avatar,
        content: fullContent,
        url,
        timestamp,
        mediaUrls,
        likes: post.attitudes_count ?? 0,
        retweets: post.reposts_count ?? 0,
        comments: post.comments_count ?? 0,
      };
    } catch (error) {
      console.error('[Weibo] 解析帖子失败:', error);
      return null;
    }
  }

  /** 从 page_info 提取视频 URL */
  private extractVideoUrl(pageInfo: any): string {
    if (!pageInfo || pageInfo.object_type !== 'video') return '';
    const mediaInfo = pageInfo.media_info ?? {};
    return (
      mediaInfo.mp4_720p_mp4 ??
      mediaInfo.mp4_hd_url ??
      mediaInfo.stream_url_hd ??
      mediaInfo.stream_url ??
      mediaInfo.mp4_sd_url ??
      ''
    );
  }

  /**
   * 解析微博时间格式：
   * "Tue Mar 17 16:43:16 +0800 2026"  →  ISO 8601
   */
  private parseWeiboDate(dateStr: string): string {
    if (!dateStr) return new Date().toISOString();
    try {
      // 微博时间格式：Wed Jan 01 12:00:00 +0800 2025
      // 直接用 Date.parse 通常能解析
      const ts = Date.parse(dateStr);
      if (!isNaN(ts)) return new Date(ts).toISOString();
    } catch {
      // ignore
    }
    return new Date().toISOString();
  }
}
