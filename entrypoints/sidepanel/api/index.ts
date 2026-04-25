import type { HotItem, HotTopicListResponse, PlatformListResponse } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

export class HotAPI {
  private static async request<T>(endpoint: string): Promise<T> {
    try {
      const url = new URL(endpoint, API_BASE_URL);

      const response = await fetch(url.toString());
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      console.log('API Response:', endpoint, data);
      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  static async getPlatforms(): Promise<string[]> {
    const data = await this.request<PlatformListResponse>('/api/v1/hot/platforms');
    return data.platforms || [];
  }

  static async getLatestHot(platform: string, limit: number = 50): Promise<HotItem[]> {
    const data = await this.request<HotTopicListResponse>(`/api/v1/hot/${platform}?limit=${limit}`);
    return Array.isArray(data.data) ? data.data : [];
  }

  static async getAllLatest(): Promise<HotItem[]> {
    const data = await this.request<any>('/api/v1/hot/all/latest');

    // 处理按平台分组的数据结构: { "weibo": { data: [...] }, "zhihu": { data: [...] } }
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      const allItems: HotItem[] = [];
      for (const platform in data) {
        const platformData = data[platform];
        if (platformData && Array.isArray(platformData.data)) {
          allItems.push(...platformData.data);
        }
      }
      return allItems;
    }

    // 兼容其他可能的数据格式
    if (Array.isArray(data)) {
      return data;
    } else if (data.data && Array.isArray(data.data)) {
      return data.data;
    }

    return [];
  }

  static async getHistory(
    platform: string,
    hours: number = 24,
    limit: number = 100
  ): Promise<HotItem[]> {
    const data = await this.request<HotItem[]>(
      `/api/v1/hot/${platform}/history?hours=${hours}&limit=${limit}`
    );
    return Array.isArray(data) ? data : [];
  }
}
