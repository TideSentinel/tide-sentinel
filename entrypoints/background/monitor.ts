import type { MonitoredAccount, AccountPost } from '../sidepanel/types/monitor';
import type { HistoryRecord, SearchHistoryItem } from '../sidepanel/types/history';
import type { KeywordMonitorConfig } from '../sidepanel/types/search';
import { MonitorManager } from '../sidepanel/monitors/MonitorManager';
import { twitterSearchMonitor } from '../sidepanel/monitors/TwitterSearchMonitor';
import { weiboSearchMonitor } from '../sidepanel/monitors/WeiboSearchMonitor';
import { douyinSearchMonitor } from '../sidepanel/monitors/DouyinSearchMonitor';
import { xinhuaSearchMonitor } from '../sidepanel/monitors/XinhuaSearchMonitor';
import { toutiaoSearchMonitor } from '../sidepanel/monitors/ToutiaoSearchMonitor';
import { tiebaSearchMonitor } from '../sidepanel/monitors/TiebaSearchMonitor';
import { zhihuSearchMonitor } from '../sidepanel/monitors/ZhihuSearchMonitor';
import { redditSearchMonitor } from '../sidepanel/monitors/RedditSearchMonitor';

const ALARM_NAME = 'account-monitor';
const SEARCH_ALARM_NAME = 'platform-search-monitor';
const DEFAULT_INTERVAL = 10; // 默认 10 分钟
const MAX_NOTIFIED_POSTS = 1000; // 最多保留 1000 条已通知记录
const MAX_HISTORY_STORAGE_BYTES = 100 * 1024 * 1024;

// 初始化监控管理器
const monitorManager = new MonitorManager();

// 存储已通知的推文 ID
let notifiedPosts = new Set<string>();
let notifiedSearchItems = new Set<string>();

// 加载已通知的推文记录
async function loadNotifiedPosts() {
  const result = await browser.storage.local.get(['notifiedPosts', 'notifiedSearchItems']);
  if (result.notifiedPosts && Array.isArray(result.notifiedPosts)) {
    notifiedPosts = new Set(result.notifiedPosts);
    console.log(`加载已通知推文记录: ${notifiedPosts.size} 条`);
  } else {
    console.log('没有已通知推文记录');
  }

  if (result.notifiedSearchItems && Array.isArray(result.notifiedSearchItems)) {
    notifiedSearchItems = new Set(result.notifiedSearchItems);
    console.log(`加载已通知平台检索记录: ${notifiedSearchItems.size} 条`);
  }
}

// 保存已通知的推文记录
async function saveNotifiedPosts() {
  const postsArray = Array.from(notifiedPosts);
  const searchArray = Array.from(notifiedSearchItems);
  await browser.storage.local.set({
    notifiedPosts: postsArray,
    notifiedSearchItems: searchArray,
  });
  console.log(`保存已通知推文记录: ${postsArray.length} 条`);
}

function parseKeywords(raw: unknown): string[] {
  if (typeof raw !== 'string') {
    return [];
  }

  return raw.split('\n').map((item) => item.trim()).filter(Boolean);
}

function matchKeywords(content: string, keywords: string[]): string[] {
  const normalized = content.toLowerCase();
  return keywords.filter((keyword) => normalized.includes(keyword.toLowerCase()));
}

async function canSaveHistory(nextRecords: HistoryRecord[]): Promise<boolean> {
  const historyBytes = new TextEncoder().encode(JSON.stringify(nextRecords)).length;
  if (historyBytes >= MAX_HISTORY_STORAGE_BYTES) {
    console.warn('历史记录存储已达到 100MB，上限后停止继续保存');
    return false;
  }

  return true;
}

// 保存到历史记录
async function saveToHistory(posts: AccountPost[]) {
  const now = new Date();
  const record: HistoryRecord = {
    id: `monitor-${now.getTime()}`,
    date: now.toISOString().split('T')[0],
    timestamp: now.toISOString(),
    type: 'monitor',
    itemCount: posts.length,
    data: posts,
  };

  console.log('后台服务保存历史记录:', record);

  const result = await browser.storage.local.get('historyRecords');
  const records: HistoryRecord[] = Array.isArray(result.historyRecords)
    ? result.historyRecords as HistoryRecord[]
    : [];
  const newRecords = [record, ...records];

  // 限制总记录数，避免存储溢出（保留最近100条记录）
  const limitedRecords = newRecords.slice(0, 100);

  if (!(await canSaveHistory(limitedRecords))) {
    return;
  }

  await browser.storage.local.set({ historyRecords: limitedRecords });

  console.log('后台服务历史记录已保存，当前总数:', limitedRecords.length);
}

async function saveSearchToHistory(items: SearchHistoryItem[]) {
  const now = new Date();
  const record: HistoryRecord = {
    id: `search-${now.getTime()}`,
    date: now.toISOString().split('T')[0],
    timestamp: now.toISOString(),
    type: 'search',
    itemCount: items.length,
    data: items,
  };

  const result = await browser.storage.local.get('historyRecords');
  const records: HistoryRecord[] = Array.isArray(result.historyRecords)
    ? result.historyRecords as HistoryRecord[]
    : [];
  const newRecords = [record, ...records];
  const limitedRecords = newRecords.slice(0, 100);

  if (!(await canSaveHistory(limitedRecords))) {
    return;
  }

  await browser.storage.local.set({ historyRecords: limitedRecords });
}

// 执行监控任务
async function performMonitoring() {
  console.log('=== 后台监控任务开始 ===', new Date().toLocaleString());

  try {
    // 获取监控账号列表
    const result = await browser.storage.local.get(['monitoredAccounts', 'monitorNotifyEnabled', 'accountKeywordEnabled', 'accountKeywords']);
    const accounts: MonitoredAccount[] = Array.isArray(result.monitoredAccounts)
      ? result.monitoredAccounts as MonitoredAccount[]
      : [];
    const notifyEnabled = result.monitorNotifyEnabled !== false;
    const accountKeywordEnabled = result.accountKeywordEnabled === true;
    const accountKeywords = parseKeywords(result.accountKeywords);

    if (accounts.length === 0) {
      console.log('没有监控账号，跳过');
      return;
    }

    console.log('监控账号数量:', accounts.length);

    // 获取所有账号的推文
    const posts = await monitorManager.fetchAllMonitoredPosts(accounts);
    console.log('获取到推文数量:', posts.length);
    console.log('当前已通知推文数量:', notifiedPosts.size);

    // 保存推文数据到 storage，供 popup 显示
    await browser.storage.local.set({
      cachedAccountPosts: posts,
      lastMonitorTime: new Date().toISOString(),
    });

    // 保存到历史记录
    await saveToHistory(posts);

    // 检查新推文并发送通知
    let newPostCount = 0;
    const newPosts: AccountPost[] = [];

    for (const post of posts) {
      const postKey = `${post.platform}-${post.id}`;

      if (notifiedPosts.has(postKey)) {
        console.log(`跳过已通知推文: ${postKey}`);
        continue;
      }

      console.log(`发现新推文: ${postKey} - ${post.accountName}: ${post.content.substring(0, 50)}...`);
      newPosts.push(post);
    }

    // 批量发送通知
    for (const post of newPosts) {
      const postKey = `${post.platform}-${post.id}`;

      const matchedKeywords = accountKeywordEnabled
        ? matchKeywords([post.content, post.authorName, post.questionTitle, post.actionLabel].filter(Boolean).join(' '), accountKeywords)
        : [];

      if (accountKeywordEnabled && accountKeywords.length > 0 && matchedKeywords.length === 0) {
        notifiedPosts.add(postKey);
        newPostCount++;
        continue;
      }

      if (notifyEnabled) {
        await browser.notifications.create({
          type: 'basic',
          iconUrl: '/icon/128.png',
          title: matchedKeywords.length > 0
            ? `📢 ${post.accountName} 命中关键字：${matchedKeywords.join('、')}`
            : `📢 ${post.accountName} 发布了新内容`,
          message: post.content.substring(0, 100),
        });
      }

      notifiedPosts.add(postKey);
      newPostCount++;
    }

    if (newPostCount > 0) {
      console.log(`发送了 ${newPostCount} 条新推文通知`);

      // 清理旧记录，只保留最近的记录
      if (notifiedPosts.size > MAX_NOTIFIED_POSTS) {
        const postsArray = Array.from(notifiedPosts);
        const recentPosts = postsArray.slice(-MAX_NOTIFIED_POSTS);
        notifiedPosts = new Set(recentPosts);
        console.log(`清理旧记录，保留最近 ${MAX_NOTIFIED_POSTS} 条`);
      }

      await saveNotifiedPosts();
    } else {
      console.log('没有新推文');
    }
  } catch (error) {
    console.error('监控任务执行失败:', error);
  }

  console.log('=== 后台监控任务结束 ===');
}

async function performPlatformSearchMonitoring() {
  try {
    const result = await browser.storage.local.get([
      'searchKeywords',
      'searchResults',
      'weiboSearchResults',
      'douyinSearchResults',
      'xinhuaSearchResults',
      'toutiaoSearchResults',
      'tiebaSearchResults',
      'zhihuSearchResults',
      'redditSearchResults',
      'searchLastUpdate',
      'platformMonitorNotifyEnabled',
      'platformKeywordEnabled',
      'platformKeywords',
    ]);

    const keywords = Array.isArray(result.searchKeywords)
      ? (result.searchKeywords as KeywordMonitorConfig[]).filter((item) => item.enabled)
      : [];

    if (keywords.length === 0) {
      return;
    }

    const twitterResults = { ...(result.searchResults as Record<string, unknown> | undefined ?? {}) };
    const weiboResults = { ...(result.weiboSearchResults as Record<string, unknown> | undefined ?? {}) };
    const douyinResults = { ...(result.douyinSearchResults as Record<string, unknown> | undefined ?? {}) };
    const xinhuaResults = { ...(result.xinhuaSearchResults as Record<string, unknown> | undefined ?? {}) };
    const toutiaoResults = { ...(result.toutiaoSearchResults as Record<string, unknown> | undefined ?? {}) };
    const tiebaResults = { ...(result.tiebaSearchResults as Record<string, unknown> | undefined ?? {}) };
    const zhihuResults = { ...(result.zhihuSearchResults as Record<string, unknown> | undefined ?? {}) };
    const redditResults = { ...(result.redditSearchResults as Record<string, unknown> | undefined ?? {}) };
    const lastUpdate = { ...(result.searchLastUpdate as Record<string, string> | undefined ?? {}) };
    const historyItems: SearchHistoryItem[] = [];
    const notifyEnabled = result.platformMonitorNotifyEnabled !== false;
    const platformKeywordEnabled = result.platformKeywordEnabled === true;
    const platformKeywords = parseKeywords(result.platformKeywords);

    for (const keyword of keywords) {
      try {
        if (keyword.platform === 'twitter') {
          twitterResults[keyword.id] = await twitterSearchMonitor.searchByKeyword(keyword.keyword);
          historyItems.push(...buildSearchHistoryItems(keyword.platform, keyword.keyword, twitterResults[keyword.id] as any[]));
        } else if (keyword.platform === 'weibo') {
          weiboResults[keyword.id] = await weiboSearchMonitor.searchByKeyword(keyword.keyword);
          historyItems.push(...buildSearchHistoryItems(keyword.platform, keyword.keyword, weiboResults[keyword.id] as any[]));
        } else if (keyword.platform === 'douyin') {
          douyinResults[keyword.id] = await douyinSearchMonitor.searchByKeyword(keyword.keyword);
          historyItems.push(...buildSearchHistoryItems(keyword.platform, keyword.keyword, douyinResults[keyword.id] as any[]));
        } else if (keyword.platform === 'xinhua') {
          xinhuaResults[keyword.id] = await xinhuaSearchMonitor.searchByKeyword(keyword.keyword);
          historyItems.push(...buildSearchHistoryItems(keyword.platform, keyword.keyword, xinhuaResults[keyword.id] as any[]));
        } else if (keyword.platform === 'toutiao') {
          toutiaoResults[keyword.id] = await toutiaoSearchMonitor.searchByKeyword(keyword.keyword);
          historyItems.push(...buildSearchHistoryItems(keyword.platform, keyword.keyword, toutiaoResults[keyword.id] as any[]));
        } else if (keyword.platform === 'tieba') {
          tiebaResults[keyword.id] = await tiebaSearchMonitor.searchByKeyword(keyword.keyword);
          historyItems.push(...buildSearchHistoryItems(keyword.platform, keyword.keyword, tiebaResults[keyword.id] as any[]));
        } else if (keyword.platform === 'zhihu') {
          zhihuResults[keyword.id] = await zhihuSearchMonitor.searchByKeyword(keyword.keyword);
          historyItems.push(...buildSearchHistoryItems(keyword.platform, keyword.keyword, zhihuResults[keyword.id] as any[]));
        } else if (keyword.platform === 'reddit') {
          redditResults[keyword.id] = await redditSearchMonitor.searchByKeyword(keyword.keyword);
          historyItems.push(...buildSearchHistoryItems(keyword.platform, keyword.keyword, redditResults[keyword.id] as any[]));
        }

        lastUpdate[keyword.id] = new Date().toISOString();
      } catch (error) {
        console.error(`平台监控刷新失败: ${keyword.platform} / ${keyword.keyword}`, error);
      }
    }

    await browser.storage.local.set({
      searchResults: twitterResults,
      weiboSearchResults: weiboResults,
      douyinSearchResults: douyinResults,
      xinhuaSearchResults: xinhuaResults,
      toutiaoSearchResults: toutiaoResults,
      tiebaSearchResults: tiebaResults,
      zhihuSearchResults: zhihuResults,
      redditSearchResults: redditResults,
      searchLastUpdate: lastUpdate,
    });

    if (historyItems.length > 0) {
      await saveSearchToHistory(historyItems);
    }

    let newSearchCount = 0;
    for (const item of historyItems) {
      const itemKey = `${item.platform}-${item.keyword}-${item.id}`;
      if (notifiedSearchItems.has(itemKey)) {
        continue;
      }

      const matchedKeywords = platformKeywordEnabled
        ? matchKeywords(`${item.title} ${item.content ?? ''}`, platformKeywords)
        : [];

      if (platformKeywordEnabled && platformKeywords.length > 0 && matchedKeywords.length === 0) {
        notifiedSearchItems.add(itemKey);
        newSearchCount += 1;
        continue;
      }

      if (notifyEnabled) {
        await browser.notifications.create({
          type: 'basic',
          iconUrl: '/icon/128.png',
          title: matchedKeywords.length > 0
            ? `🔎 ${item.platform} 命中关键字：${matchedKeywords.join('、')}`
            : `🔎 ${item.platform} 出现新的检索结果`,
          message: `${item.keyword} · ${item.title}`.slice(0, 100),
        });
      }

      notifiedSearchItems.add(itemKey);
      newSearchCount += 1;
    }

    if (newSearchCount > 0) {
      if (notifiedSearchItems.size > MAX_NOTIFIED_POSTS) {
        const searchArray = Array.from(notifiedSearchItems);
        notifiedSearchItems = new Set(searchArray.slice(-MAX_NOTIFIED_POSTS));
      }
      await saveNotifiedPosts();
    }
  } catch (error) {
    console.error('平台监控后台任务执行失败:', error);
  }
}

function buildSearchHistoryItems(platform: string, keyword: string, items: any[]): SearchHistoryItem[] {
  return (Array.isArray(items) ? items : []).map((item, index) => ({
    id: String(item.id || `${platform}-${keyword}-${index}`),
    platform,
    keyword,
    title: item.title || item.text || '无标题',
    content: item.content || item.abstract || item.text || '',
    url: item.link || item.url || '',
    timestamp: item.created_at || new Date().toISOString(),
  }));
}

// 设置监控定时器
async function setupMonitorAlarm() {
  // 获取用户设置的监控间隔
  const result = await browser.storage.local.get('monitorInterval');
  const raw = result.monitorInterval;
  const interval = typeof raw === 'number' && isFinite(raw)
    ? Math.max(1, Math.min(raw, 1440))
    : DEFAULT_INTERVAL;

  console.log(`设置监控定时器，间隔: ${interval} 分钟`);

  // 清除旧的定时器
  await browser.alarms.clear(ALARM_NAME);

  // 创建新的定时器
  await browser.alarms.create(ALARM_NAME, {
    periodInMinutes: interval,
  });

  // 立即执行一次
  await performMonitoring();
}

async function setupSearchMonitorAlarm() {
  const result = await browser.storage.local.get('platformMonitorInterval');
  const rawInterval = result.platformMonitorInterval;
  const interval = typeof rawInterval === 'number' && isFinite(rawInterval)
    ? Math.max(1, Math.min(rawInterval, 1440))
    : DEFAULT_INTERVAL;

  await browser.alarms.clear(SEARCH_ALARM_NAME);
  await browser.alarms.create(SEARCH_ALARM_NAME, {
    periodInMinutes: interval,
  });

  await performPlatformSearchMonitoring();
}

// 监听定时器事件
browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    performMonitoring();
  }

  if (alarm.name === SEARCH_ALARM_NAME) {
    performPlatformSearchMonitoring();
  }
});

// 监听存储变化，当监控设置改变时重新设置定时器
browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local') {
    if (changes.monitorInterval || changes.monitoredAccounts || changes.monitorNotifyEnabled || changes.accountKeywordEnabled || changes.accountKeywords) {
      console.log('监控设置已更改，重新设置定时器');
      setupMonitorAlarm();
    }

    if (changes.platformMonitorInterval || changes.platformMonitorNotifyEnabled || changes.platformKeywordEnabled || changes.platformKeywords) {
      setupSearchMonitorAlarm();
    }

    if (changes.searchKeywords) {
      setupSearchMonitorAlarm();
    }
  }
});

// 初始化
(async () => {
  console.log('后台监控服务初始化');
  await loadNotifiedPosts();
  await setupMonitorAlarm();
  await setupSearchMonitorAlarm();
  captureTransactionId();
  captureDouyinSearchContext();
})();

// 拦截 x.com SearchTimeline 请求，自动捕获 endpoint ID 与对应的 x-client-transaction-id
function captureTransactionId() {
  browser.webRequest.onSendHeaders.addListener(
    (details) => {
      const toSave: Record<string, string> = {};
      const match = details.url.match(/\/graphql\/([^/]+)\/SearchTimeline/);

      if (!match?.[1]) {
        return;
      }

      toSave.twitterSearchEndpointId = match[1];

      const txHeader = details.requestHeaders?.find(
        (h) => h.name.toLowerCase() === 'x-client-transaction-id',
      );
      if (txHeader?.value) {
        toSave.twitterTransactionId = txHeader.value;
        console.log('已捕获 Twitter SearchTimeline 凭证:', {
          endpointId: match[1],
          transactionId: txHeader.value,
        });
      }

      if (toSave.twitterSearchEndpointId && toSave.twitterTransactionId) {
        browser.storage.local.set(toSave);
      }
    },
    { urls: ['*://*.x.com/i/api/*', '*://*.twitter.com/i/api/*'] },
    ['requestHeaders'],
  );
}

function captureDouyinSearchContext() {
  browser.webRequest.onBeforeRequest.addListener(
    (details) => {
      try {
        const url = new URL(details.url);
        const params = Object.fromEntries(url.searchParams.entries());
        if (!params.keyword) {
          return;
        }

        browser.storage.local.set({
          douyinSearchContext: {
            params,
            capturedAt: new Date().toISOString(),
          },
        });

        console.log('已捕获抖音搜索上下文');
      } catch (error) {
        console.error('捕获抖音搜索上下文失败:', error);
      }

      return undefined;
    },
    {
      urls: ['*://www.douyin.com/aweme/v1/web/general/search/single/*'],
      types: ['xmlhttprequest'],
    },
  );
}

export {};
