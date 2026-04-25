import type { HotItem } from './index';
import type { AccountPost } from './monitor';

export interface SearchHistoryItem {
  id: string;
  platform: string;
  keyword: string;
  title: string;
  content?: string;
  url: string;
  timestamp: string;
}

export interface HistoryRecord {
  id: string; // 唯一标识
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO string
  type: 'hot' | 'monitor' | 'search';
  platform?: string; // 对于热点新闻，记录平台
  itemCount: number; // 记录数量
  data: HotItem[] | AccountPost[] | SearchHistoryItem[];
}

export interface HistorySettings {
  retentionDays: number; // 保留天数，默认7天
  autoCleanup: boolean; // 是否自动清理，默认true
}
