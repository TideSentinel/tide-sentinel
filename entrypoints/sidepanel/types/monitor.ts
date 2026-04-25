// 监控账号配置
export interface MonitoredAccount {
  id: string;
  platform: 'twitter' | 'weibo' | 'instagram' | 'youtube' | 'zhihu' | 'reddit';
  accountId: string; // 用户名（screen_name 或 handle）
  userId?: string; // 平台内部 ID（可选，用于优化）
  accountName: string;
  accountAvatar?: string;
  enabled: boolean;
  addedAt: string;
}

// 账号发帖数据
export interface AccountPost {
  id: string;
  platform: string;
  accountId: string;
  accountName: string;
  accountAvatar?: string;
  actorName?: string;
  actionLabel?: string;
  targetType?: string;
  authorName?: string;
  questionTitle?: string;
  content: string;
  url: string;
  timestamp: string;
  mediaUrls?: string[];
  likes?: number;
  retweets?: number;
  comments?: number;
  // YouTube 特有字段
  duration?: string;
  views?: string;
}

// 平台监控器接口
export interface PlatformMonitor {
  platform: string;
  fetchPosts(accountId: string, limit?: number): Promise<AccountPost[]>;
  validateAccount(accountId: string): Promise<boolean>;
}
