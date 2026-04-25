export interface HotItem {
  id: number;
  platform: string;
  topic_id: string;
  title: string;
  url: string;
  mobile_url?: string | null;
  extra?: Record<string, any> | null;
  rank?: number | null;
  crawled_at: string;
  created_at: string;
}

export interface HotTopicListResponse {
  platform: string;
  crawled_at: string;
  total: number;
  data: HotItem[];
}

export interface PlatformListResponse {
  platforms: string[];
}
