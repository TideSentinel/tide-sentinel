import type { PlatformMonitor, MonitoredAccount, AccountPost } from '../types/monitor';
import { TwitterMonitor } from './TwitterMonitor';
import { YoutubeMonitor } from './YoutubeMonitor';
import { WeiboMonitor } from './WeiboMonitor';
import { ZhihuMonitor } from './ZhihuMonitor';
import { RedditMonitor } from './RedditMonitor';

export class MonitorManager {
  private monitors: Map<string, PlatformMonitor> = new Map();

  constructor() {
    // 注册所有平台监控器
    this.registerMonitor(new TwitterMonitor());
    this.registerMonitor(new YoutubeMonitor());
    this.registerMonitor(new WeiboMonitor());
    this.registerMonitor(new ZhihuMonitor());
    this.registerMonitor(new RedditMonitor());
    // 后续添加其他平台：
    // this.registerMonitor(new InstagramMonitor());
  }

  private registerMonitor(monitor: PlatformMonitor) {
    this.monitors.set(monitor.platform, monitor);
  }

  async fetchAccountPosts(account: MonitoredAccount, limit?: number): Promise<AccountPost[]> {
    const monitor = this.monitors.get(account.platform);
    if (!monitor) {
      console.warn(`No monitor found for platform: ${account.platform}`);
      return [];
    }

    const posts = await monitor.fetchPosts(account.accountId, limit);

    // 使用用户设置的自定义昵称替换 API 返回的名称
    return posts.map(post => ({
      ...post,
      accountName: account.accountName,
      actorName: post.actorName || post.accountName,
    }));
  }

  async fetchAllMonitoredPosts(accounts: MonitoredAccount[]): Promise<AccountPost[]> {
    const enabledAccounts = accounts.filter(acc => acc.enabled);
    const results = await Promise.all(
      enabledAccounts.map(account => this.fetchAccountPosts(account, 10))
    );

    // 合并所有帖子并按时间排序
    const allPosts = results.flat();
    return allPosts.sort((a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  async getAllPosts(): Promise<AccountPost[]> {
    const result = await browser.storage.local.get('monitoredAccounts');
    const accounts = Array.isArray(result.monitoredAccounts)
      ? result.monitoredAccounts as MonitoredAccount[]
      : [];
    return this.fetchAllMonitoredPosts(accounts);
  }

  async validateAccount(platform: string, accountId: string): Promise<boolean> {
    const monitor = this.monitors.get(platform);
    if (!monitor) {
      return false;
    }
    return monitor.validateAccount(accountId);
  }

  getSupportedPlatforms(): string[] {
    return Array.from(this.monitors.keys());
  }
}

// 单例实例
export const monitorManager = new MonitorManager();
