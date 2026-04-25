import type { PlatformMonitor, AccountPost } from '../types/monitor';
import { parseYoutubeRelativeTime, findVideoRenderers, getYoutubeVideoUrl } from '../utils/youtubeUtils';

/**
 * YouTube 监控器
 *
 * 权限要求（manifest.json）:
 * - permissions: ["alarms", "notifications", "storage"]
 * - host_permissions: ["https://www.youtube.com/*"]
 */
export class YoutubeMonitor implements PlatformMonitor {
  platform = 'youtube';

  /**
   * 获取 YouTube 频道的最新视频
   * @param handle YouTube 频道 handle（如 @MrBeast）
   * @param limit 获取视频数量限制
   */
  async fetchPosts(handle: string, limit: number = 20): Promise<AccountPost[]> {
    try {
      console.log(`[YouTube] 开始获取频道视频: ${handle}`);

      // 确保 handle 以 @ 开头
      const channelHandle = handle.startsWith('@') ? handle : `@${handle}`;
      const url = `https://www.youtube.com/${channelHandle}/videos`;

      // 发送请求获取 HTML
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        },
        signal: AbortSignal.timeout(10000), // 10 秒超时
      });

      if (!response.ok) {
        console.error(`[YouTube] HTTP 错误: ${response.status}`);
        return [];
      }

      const html = await response.text();

      // 提取 ytInitialData
      const ytInitialData = this.extractYtInitialData(html);
      if (!ytInitialData) {
        console.error('[YouTube] 未找到 ytInitialData');
        return [];
      }

      // 递归查找所有 videoRenderer
      const videoRenderers = findVideoRenderers(ytInitialData);
      console.log(`[YouTube] 找到 ${videoRenderers.length} 个视频`);

      // 解析视频数据
      const posts = videoRenderers
        .slice(0, limit)
        .map(renderer => this.parseVideoRenderer(renderer, handle))
        .filter((post): post is AccountPost => post !== null);

      return posts;
    } catch (error) {
      console.error('[YouTube] 获取视频失败:', error);
      return [];
    }
  }

  /**
   * 验证 YouTube 频道是否存在
   */
  async validateAccount(handle: string): Promise<boolean> {
    try {
      const posts = await this.fetchPosts(handle, 1);
      return posts.length > 0;
    } catch {
      return false;
    }
  }

  /**
   * 从 HTML 中提取 ytInitialData
   */
  private extractYtInitialData(html: string): any | null {
    try {
      // 正则匹配: var ytInitialData = {...};
      const pattern = /var ytInitialData = (\{.*?\});/;
      const match = html.match(pattern);

      if (!match || !match[1]) {
        return null;
      }

      return JSON.parse(match[1]);
    } catch (error) {
      console.error('[YouTube] 解析 ytInitialData 失败:', error);
      return null;
    }
  }

  /**
   * 解析 videoRenderer 对象为 AccountPost
   */
  private parseVideoRenderer(renderer: any, handle: string): AccountPost | null {
    try {
      // 使用可选链进行防御性编程
      const videoId = renderer?.videoId;
      const title = renderer?.title?.runs?.[0]?.text;
      const author = renderer?.ownerText?.runs?.[0]?.text;
      const duration = renderer?.lengthText?.simpleText || '未知';
      const views = renderer?.viewCountText?.simpleText || '0次观看';
      const publishedTime = renderer?.publishedTimeText?.simpleText || '未知';
      const thumbnail = renderer?.thumbnail?.thumbnails?.at?.(0)?.url;

      if (!videoId || !title) {
        return null;
      }

      // 转换相对时间为 ISO 时间戳
      const timestamp = parseYoutubeRelativeTime(publishedTime);

      return {
        id: videoId,
        platform: 'youtube',
        accountId: handle,
        accountName: author || handle,
        content: title,
        url: getYoutubeVideoUrl(videoId),
        timestamp,
        mediaUrls: thumbnail ? [thumbnail] : [],
        duration,
        views,
      };
    } catch (error) {
      console.error('[YouTube] 解析视频失败:', error);
      return null;
    }
  }
}
