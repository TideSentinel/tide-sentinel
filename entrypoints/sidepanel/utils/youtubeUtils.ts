// YouTube 相对时间转换为 ISO 时间戳
export function parseYoutubeRelativeTime(relativeTime: string): string {
  const now = new Date();

  // 匹配模式：数字 + 单位
  const match = relativeTime.match(/(\d+)\s*(秒|分钟|小时|天|周|个月|年)/);

  if (!match) {
    return now.toISOString();
  }

  const value = parseInt(match[1]);
  const unit = match[2];

  switch (unit) {
    case '秒':
      now.setSeconds(now.getSeconds() - value);
      break;
    case '分钟':
      now.setMinutes(now.getMinutes() - value);
      break;
    case '小时':
      now.setHours(now.getHours() - value);
      break;
    case '天':
      now.setDate(now.getDate() - value);
      break;
    case '周':
      now.setDate(now.getDate() - value * 7);
      break;
    case '个月':
      now.setMonth(now.getMonth() - value);
      break;
    case '年':
      now.setFullYear(now.getFullYear() - value);
      break;
  }

  return now.toISOString();
}

// 递归查找 JSON 树中的所有 videoRenderer 对象
export function findVideoRenderers(obj: any): any[] {
  const results: any[] = [];

  function search(current: any) {
    if (!current) return;

    if (typeof current === 'object') {
      // 如果是 videoRenderer 对象，添加到结果
      if (current.videoRenderer) {
        results.push(current.videoRenderer);
      }

      // 递归搜索对象的所有值
      if (Array.isArray(current)) {
        current.forEach(item => search(item));
      } else {
        Object.values(current).forEach(value => search(value));
      }
    }
  }

  search(obj);
  return results;
}

// 提取视频 URL
export function getYoutubeVideoUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
