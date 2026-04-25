import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Card,
  CardBody,
  Button,
  Tabs,
  Tab,
  Chip,
  Skeleton,
} from "@heroui/react";
import { HotAPI } from "./api";
import type { HotItem } from "./types";
import type { AccountPost, MonitoredAccount } from "./types/monitor";
import type { FavoriteItem } from "./components/FavoriteList";
import type { HistoryRecord } from "./types/history";
import { monitorManager } from "./monitors/MonitorManager";
import AccountPostList from "./components/AccountPostList";
import FavoriteList from "./components/FavoriteList";
import HistoryList from "./components/HistoryList";
import AccountManagement from "./components/AccountManagement";
import HotNewsItem from "./components/HotNewsItem";
import PlatformFilter from "./components/PlatformFilter";
import PlatformSearch from "./components/PlatformSearch";
import UnifiedSettings from "./components/UnifiedSettings";
import { openSafeUrl } from "./utils/openUrl";

const MAX_HISTORY_STORAGE_BYTES = 100 * 1024 * 1024;

type TabType = "hot" | "monitor" | "search" | "favorite" | "history" | "settings";

function App() {
  const [activeTab, setActiveTab] = useState<TabType>("hot");
  const [hotItems, setHotItems] = useState<HotItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  // 分页相关状态
  const [displayCount, setDisplayCount] = useState<number>(50); // 初始显示50条
  const ITEMS_PER_PAGE = 50;

  // 账号监控相关状态
  const [monitorPosts, setMonitorPosts] = useState<AccountPost[]>([]);
  const [monitoredAccounts, setMonitoredAccounts] = useState<MonitoredAccount[]>([]);
  const [monitorLoading, setMonitorLoading] = useState<boolean>(false);
  const [showAccountManagement, setShowAccountManagement] = useState<boolean>(false);
  const [lastMonitorUpdate, setLastMonitorUpdate] = useState<Date>(new Date());
  const [monitorInterval, setMonitorInterval] = useState<number>(10);
  const [activeMonitorPlatform, setActiveMonitorPlatform] = useState<string>('all');
  const [selectedMonitorAccountId, setSelectedMonitorAccountId] = useState<string | null>(null);

  // 平台筛选
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [availablePlatforms, setAvailablePlatforms] = useState<string[]>([]);

  // 关键字监控
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordEnabled, setKeywordEnabled] = useState<boolean>(false);

  // 收藏相关状态
  const [favoriteItems, setFavoriteItems] = useState<FavoriteItem[]>([]);

  // 历史记录相关状态
  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);

  // 已读标记
  const [readItems, setReadItems] = useState<Set<string>>(new Set());

  // 加载热点数据
  const loadCachedHotData = async () => {
    const result = await browser.storage.local.get([
      "cachedHotItems",
      "lastHotUpdateTime",
    ]);
    if (Array.isArray(result.cachedHotItems)) {
      setHotItems(result.cachedHotItems as HotItem[]);
      if (typeof result.lastHotUpdateTime === 'string') {
        setLastUpdate(new Date(result.lastHotUpdateTime));
      }
    }
  };

  const fetchHotData = async () => {
    setLoading(true);
    try {
      const data = await HotAPI.getAllLatest();
      setHotItems(data || []);
      setLastUpdate(new Date());
      setDisplayCount(ITEMS_PER_PAGE); // 重置显示数量

      await browser.storage.local.set({
        cachedHotItems: data || [],
        lastHotUpdateTime: new Date().toISOString(),
      });

      // 保存历史记录
      await saveHistoryRecord('hot', data || []);

      // 检查关键字
      await checkKeywords(data || []);
    } catch (error) {
      console.error("Failed to fetch hot data:", error);
    } finally {
      setLoading(false);
    }
  };

  // 使用useMemo优化，只在hotItems或displayCount变化时重新计算
  const displayedHotItems = useMemo(() => {
    return hotItems.slice(0, displayCount);
  }, [hotItems, displayCount]);

  // 提取可用平台列表
  useEffect(() => {
    const platforms = Array.from(new Set(hotItems.map(item => item.platform).filter(Boolean)));
    setAvailablePlatforms(platforms);
  }, [hotItems]);

  // 根据平台筛选热点数据
  const filteredHotItems = useMemo(() => {
    if (selectedPlatform === 'all') {
      return hotItems;
    }
    return hotItems.filter(item => item.platform === selectedPlatform);
  }, [hotItems, selectedPlatform]);

  // 显示的热点数据（应用分页）
  const displayedFilteredHotItems = useMemo(() => {
    return filteredHotItems.slice(0, displayCount);
  }, [filteredHotItems, displayCount]);

  // 加载更多
  const loadMoreHotItems = () => {
    setDisplayCount(prev => Math.min(prev + ITEMS_PER_PAGE, filteredHotItems.length));
  };

  // 检查关键字并发送通知
  const checkKeywords = useCallback(async (items: HotItem[]) => {
    if (!keywordEnabled) return;

    // 确保 keywords 是数组格式
    let keywordArray: string[] = [];
    if (Array.isArray(keywords)) {
      keywordArray = keywords;
    } else if (typeof (keywords as unknown) === 'string') {
      // 如果是字符串，转换为数组
      keywordArray = (keywords as unknown as string)
        .split('\n')
        .map((k: string) => k.trim())
        .filter((k: string) => k.length > 0);
    }

    if (keywordArray.length === 0) return;

    console.log('检查关键字:', keywordArray, '启用状态:', keywordEnabled);

    for (const item of items) {
      const title = item.title?.toLowerCase() || '';
      const matchedKeywords = keywordArray.filter(keyword =>
        title.includes(keyword.toLowerCase())
      );

      if (matchedKeywords.length > 0) {
        console.log('匹配到关键字:', matchedKeywords, '标题:', item.title);

        // 发送浏览器通知
        if ('Notification' in window) {
          if (Notification.permission === 'granted') {
            new Notification('🔥 关键字匹配提醒', {
              body: `发现关键字 "${matchedKeywords.join(', ')}" 在: ${item.title}`,
              icon: '/icon/128.png',
              tag: `keyword-${item.id}`, // 防止重复通知
            });
          } else if (Notification.permission === 'default') {
            // 如果权限未授予，请求权限
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
              new Notification('🔥 关键字匹配提醒', {
                body: `发现关键字 "${matchedKeywords.join(', ')}" 在: ${item.title}`,
                icon: '/icon/128.png',
                tag: `keyword-${item.id}`,
              });
            }
          }
        }
      }
    }
  }, [keywords, keywordEnabled]);

  // 加载账号监控数据
  const loadMonitorData = async () => {
    setMonitorLoading(true);
    try {
      const posts = await monitorManager.getAllPosts();
      setMonitorPosts(posts);
      setLastMonitorUpdate(new Date());

      // 缓存数据
      await browser.storage.local.set({
        cachedMonitorPosts: posts,
        lastMonitorUpdateTime: new Date().toISOString(),
      });

      // 保存历史记录
      if (posts.length > 0) {
        await saveHistoryRecord('monitor', posts);
      }
    } catch (error) {
      console.error("Failed to load monitor data:", error);
    } finally {
      setMonitorLoading(false);
    }
  };

  const loadMonitoredAccounts = async () => {
    const result = await browser.storage.local.get(['monitoredAccounts']);
    setMonitoredAccounts(Array.isArray(result.monitoredAccounts) ? result.monitoredAccounts as MonitoredAccount[] : []);
  };

  // 加载缓存的监控数据
  const loadCachedMonitorData = async () => {
    const result = await browser.storage.local.get([
      "cachedMonitorPosts",
      "lastMonitorUpdateTime",
    ]);
    if (Array.isArray(result.cachedMonitorPosts)) {
      setMonitorPosts(result.cachedMonitorPosts as AccountPost[]);
      if (typeof result.lastMonitorUpdateTime === 'string') {
        setLastMonitorUpdate(new Date(result.lastMonitorUpdateTime));
      }
    }
  };

  // 加载收藏数据
  const loadFavorites = async () => {
    const result = await browser.storage.local.get(["favorites"]);
    if (Array.isArray(result.favorites)) {
      setFavoriteItems(result.favorites as FavoriteItem[]);
    }
  };

  // 加载历史记录
  const loadHistory = async () => {
    const result = await browser.storage.local.get(["historyRecords"]);
    if (Array.isArray(result.historyRecords)) {
      setHistoryRecords(result.historyRecords as HistoryRecord[]);
    }
  };

  // 加载已读标记
  const loadReadItems = async () => {
    const result = await browser.storage.local.get(["readItems"]);
    if (Array.isArray(result.readItems)) {
      setReadItems(new Set(result.readItems as string[]));
    }
  };

  useEffect(() => {
    loadCachedHotData();
    loadCachedMonitorData();
    loadMonitoredAccounts();
    loadFavorites();
    loadHistory();
    loadReadItems();
    loadMonitorInterval();
    loadKeywordSettings();

    // 请求通知权限
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const listener = (changes: Record<string, any>) => {
      if (changes.monitoredAccounts) {
        setMonitoredAccounts(Array.isArray(changes.monitoredAccounts.newValue) ? changes.monitoredAccounts.newValue as MonitoredAccount[] : []);
      }
      if (changes.historyRecords) {
        setHistoryRecords(Array.isArray(changes.historyRecords.newValue) ? changes.historyRecords.newValue as HistoryRecord[] : []);
      }
    };

    browser.storage.onChanged.addListener(listener);
    return () => browser.storage.onChanged.removeListener(listener);
  }, []);

  const monitorPlatforms = useMemo(() => {
    return monitorManager.getSupportedPlatforms() as string[];
  }, []);

  const filteredMonitorAccounts = useMemo(() => {
    if (activeMonitorPlatform === 'all') {
      return monitoredAccounts;
    }

    return monitoredAccounts.filter((account) => account.platform === activeMonitorPlatform);
  }, [activeMonitorPlatform, monitoredAccounts]);

  const filteredMonitorPosts = useMemo(() => {
    const byPlatform = activeMonitorPlatform === 'all'
      ? monitorPosts
      : monitorPosts.filter((post) => post.platform === activeMonitorPlatform);

    if (!selectedMonitorAccountId) {
      return byPlatform;
    }

    const selectedAccount = monitoredAccounts.find((account) => account.id === selectedMonitorAccountId);
    if (!selectedAccount) {
      return byPlatform;
    }

    return byPlatform.filter((post) => post.platform === selectedAccount.platform && post.accountId === selectedAccount.accountId);
  }, [activeMonitorPlatform, monitorPosts, monitoredAccounts, selectedMonitorAccountId]);

  const selectedMonitorAccount = useMemo(
    () => monitoredAccounts.find((account) => account.id === selectedMonitorAccountId) ?? null,
    [monitoredAccounts, selectedMonitorAccountId],
  );

  useEffect(() => {
    if (monitorPlatforms.length === 0) {
      setActiveMonitorPlatform('all');
      return;
    }

    if (activeMonitorPlatform === 'all') {
      return;
    }

    if (!monitorPlatforms.includes(activeMonitorPlatform)) {
      setActiveMonitorPlatform(monitorPlatforms[0]);
    }
  }, [activeMonitorPlatform, monitorPlatforms]);

  useEffect(() => {
    if (filteredMonitorAccounts.length === 0) {
      setSelectedMonitorAccountId(null);
      return;
    }

    const hasSelected = filteredMonitorAccounts.some((account) => account.id === selectedMonitorAccountId);
    if (!hasSelected) {
      setSelectedMonitorAccountId(filteredMonitorAccounts[0].id);
    }
  }, [filteredMonitorAccounts, selectedMonitorAccountId]);

  // 加载监控间隔设置
  const loadMonitorInterval = async () => {
    const result = await browser.storage.local.get('monitorInterval');
    if (typeof result.monitorInterval === 'number') {
      setMonitorInterval(result.monitorInterval);
    }
  };

  // 加载关键字设置
  const loadKeywordSettings = async () => {
    const result = await browser.storage.local.get(['keywords', 'keywordEnabled']);
    if (typeof result.keywords === 'string') {
      // 将字符串按行分割成数组，并过滤空行
      const keywordArray = result.keywords
        .split('\n')
        .map((k: string) => k.trim())
        .filter((k: string) => k.length > 0);
      setKeywords(keywordArray);
    }
    if (typeof result.keywordEnabled === 'boolean') {
      setKeywordEnabled(result.keywordEnabled);
    }
  };

  // 热点新闻自动刷新（基于用户设置的刷新间隔）
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    const setupAutoRefresh = async () => {
      const result = await browser.storage.local.get('hotRefreshInterval');
      const refreshInterval = typeof result.hotRefreshInterval === 'number' ? result.hotRefreshInterval : 10;

      intervalId = setInterval(() => {
        if (activeTab === 'hot') {
          console.log('自动刷新热点新闻...');
          fetchHotData();
        }
      }, refreshInterval * 60 * 1000);
    };

    setupAutoRefresh();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeTab]);

  // 账号监控定时刷新（基于用户设置的监控间隔）
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    const setupMonitorRefresh = async () => {
      const result = await browser.storage.local.get('monitorInterval');
      const monitorInterval = typeof result.monitorInterval === 'number' ? result.monitorInterval : 10; // 默认10分钟

      intervalId = setInterval(() => {
        if (activeTab === 'monitor') {
          console.log('定时刷新账号监控数据...');
          loadMonitorData();
        }
      }, monitorInterval * 60 * 1000);
    };

    setupMonitorRefresh();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeTab]);

  const handleItemClick = (url: string) => {
    openSafeUrl(url);
  };

  // 添加收藏
  const handleAddFavorite = useCallback(async (itemId: string, type: 'hot' | 'monitor', data: HotItem | AccountPost) => {
    const newFavorite: FavoriteItem = {
      id: itemId,
      type,
      data,
      favoritedAt: new Date().toISOString(),
    };
    const updatedFavorites = [...favoriteItems, newFavorite];
    setFavoriteItems(updatedFavorites);
    await browser.storage.local.set({ favorites: updatedFavorites });
  }, [favoriteItems]);

  // 移除收藏
  const handleRemoveFavorite = useCallback(async (itemId: string) => {
    const updatedFavorites = favoriteItems.filter(fav => fav.id !== itemId);
    setFavoriteItems(updatedFavorites);
    await browser.storage.local.set({ favorites: updatedFavorites });
  }, [favoriteItems]);

  // 切换收藏状态
  const handleToggleFavorite = useCallback((itemId: string, item: HotItem, isFavorited: boolean) => {
    if (isFavorited) {
      handleRemoveFavorite(itemId);
    } else {
      handleAddFavorite(itemId, 'hot', item);
    }
  }, [handleAddFavorite, handleRemoveFavorite]);

  // 标记为已读
  const handleMarkAsRead = async (itemId: string) => {
    const updatedReadItems = new Set(readItems);
    updatedReadItems.add(itemId);
    setReadItems(updatedReadItems);
    await browser.storage.local.set({ readItems: Array.from(updatedReadItems) });
  };

  // 保存历史记录
  const saveHistoryRecord = async (type: 'hot' | 'monitor', data: HotItem[] | AccountPost[]) => {
    const today = new Date().toISOString().split('T')[0];
    const newRecord: HistoryRecord = {
      id: `${type}-${Date.now()}`,
      type,
      date: today,
      timestamp: new Date().toISOString(),
      itemCount: data.length,
      data,
      platform: type === 'hot' ? undefined : 'mixed',
    };

    const result = await browser.storage.local.get(['historyRecords']);
    const existingRecords: HistoryRecord[] = Array.isArray(result.historyRecords)
      ? result.historyRecords as HistoryRecord[]
      : [];

    // 限制历史记录数量，只保留最近30天的记录
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const filteredRecords = existingRecords.filter(record =>
      new Date(record.timestamp) > thirtyDaysAgo
    );

    const updatedRecords = [newRecord, ...filteredRecords].slice(0, 100); // 最多保留100条

    const historyBytes = new TextEncoder().encode(JSON.stringify(updatedRecords)).length;
    if (historyBytes >= MAX_HISTORY_STORAGE_BYTES) {
      console.warn('历史记录存储已达到 100MB，上限后停止继续保存');
      return;
    }

    await browser.storage.local.set({ historyRecords: updatedRecords });
    setHistoryRecords(updatedRecords);
  };

  return (
    <div className="w-full h-screen bg-[#F9FAFB] dark:bg-[#121212] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full bg-white/70 dark:bg-black/70 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="w-8 h-8 bg-orange-100 dark:bg-orange-950 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-orange-600 text-lg">🔥</span>
            </div>
            <h1 className="min-w-0 truncate text-[18px] font-bold tracking-tight">全网实时舆情与社媒动态监测</h1>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              size="sm"
              variant="flat"
              className="font-medium text-[14px] bg-slate-100 dark:bg-slate-800"
              onPress={activeTab === 'hot' ? fetchHotData : loadMonitorData}
              isLoading={loading || monitorLoading}
            >
              同步刷新
            </Button>
            {activeTab === 'hot' && (
              <Button
                size="sm"
                variant="flat"
                color="default"
                onPress={() => setActiveTab('settings')}
              >
                ⚙️ 设置
              </Button>
            )}
            {activeTab === 'monitor' && (
              <>
                <Button
                  size="sm"
                  variant="flat"
                  color="default"
                  onPress={() => setActiveTab('settings')}
                >
                  ⚙️ 设置
                </Button>
                <Button
                  size="sm"
                  variant="flat"
                  color="primary"
                  onPress={() => setShowAccountManagement(true)}
                  className="text-[12px] font-medium"
                >
                  👥 账号监控管理
                  <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-primary-100 px-1.5 text-[10px] text-primary-700 dark:bg-primary-900 dark:text-primary-200">
                    {monitoredAccounts.length}
                  </span>
                </Button>
              </>
            )}
            {activeTab === 'history' && (
              <Button
                size="sm"
                variant="flat"
                color="default"
                onPress={() => setActiveTab('settings')}
              >
                ⚙️ 设置
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="px-3 pt-3">
        <a
          href="https://x.com/TideSentinel"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-left shadow-sm transition hover:border-slate-300 dark:hover:border-slate-700"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
              官方帐号
            </div>
            <div className="mt-1 text-[14px] font-semibold text-slate-900 dark:text-slate-100">
              @TideSentinel
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 flex-shrink-0">
            <img src="/platforms/x.png" alt="X" className="h-4 w-4 rounded-sm object-cover" />
          </div>
        </a>
      </div>

      {/* Tabs */}
      <div className="px-2 pt-2">
        <Tabs
          selectedKey={activeTab}
          onSelectionChange={(key) => setActiveTab(key as TabType)}
          variant="light"
          classNames={{
            tabList:
              "w-full bg-transparent border-b border-gray-100 dark:border-gray-800",
            tab: "h-9 px-2",
            tabContent:
              "group-data-[selected=true]:text-slate-900 dark:group-data-[selected=true]:text-white text-[13px] font-medium",
          }}
        >
          <Tab key="hot" title="热门新闻" />
          <Tab key="monitor" title="账号监控" />
          <Tab key="search" title="平台监控" />
          <Tab key="favorite" title="收藏" />
          <Tab key="history" title="历史" />
          <Tab key="settings" title="设置" />
        </Tabs>
      </div>

      {/* Content */}
      <div className="flex-1 p-3 space-y-3 overflow-y-auto">
        {activeTab === "hot" && (
          <>
            {/* 状态栏 */}
            <div className="flex items-center justify-between text-[12px] px-1">
              <span className="text-gray-400">
                🕐 {lastUpdate.toLocaleTimeString()} 更新
              </span>
              {filteredHotItems.length > 0 && (
                <span className="text-gray-400">
                  {selectedPlatform !== 'all' ? `${filteredHotItems.length} 条` : `共 ${filteredHotItems.length} 条`}
                </span>
              )}
            </div>

            <Card radius="lg" className="border-none bg-amber-50 dark:bg-amber-950">
              <CardBody className="p-2 text-[12px] text-amber-700 dark:text-amber-300">
                这里负责展示国内外各大平台的热点趋势新闻，方便你快速浏览当天的重要话题与舆情变化。
              </CardBody>
            </Card>

            {/* 平台筛选 */}
            {availablePlatforms.length > 0 && (
              <PlatformFilter
                platforms={availablePlatforms}
                selectedPlatform={selectedPlatform}
                onPlatformChange={setSelectedPlatform}
              />
            )}

            {/* 骨架屏 */}
            {loading && hotItems.length === 0 ? (
              <div className="space-y-2">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} shadow="none" className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 overflow-hidden">
                    <CardBody className="p-0">
                      <div className="flex">
                        <div className="w-1 bg-gray-100 dark:bg-gray-800" />
                        <div className="flex gap-3 p-3 flex-1">
                          <Skeleton className="w-7 h-7 rounded-lg flex-shrink-0" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-3.5 w-4/5 rounded-lg" />
                            <Skeleton className="h-3 w-2/5 rounded-lg" />
                          </div>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            ) : (
              <>
                {/* 热点列表 - 使用优化的组件 */}
                {displayedFilteredHotItems.map((item, index) => {
                  const itemId = `hot-${item.id || index}`;
                  const isFavorited = favoriteItems.some(fav => fav.id === itemId);

                  return (
                    <HotNewsItem
                      key={item.id || index}
                      item={item}
                      index={index}
                      isFavorited={isFavorited}
                      onItemClick={handleItemClick}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  );
                })}

                {/* 加载更多按钮 */}
                {displayCount < filteredHotItems.length && (
                  <div className="flex justify-center py-4">
                    <Button
                      color="primary"
                      variant="flat"
                      onPress={loadMoreHotItems}
                      className="text-[14px]"
                    >
                      加载更多 ({filteredHotItems.length - displayCount} 条)
                    </Button>
                  </div>
                )}

                {/* 已全部加载提示 */}
                {displayCount >= filteredHotItems.length && filteredHotItems.length > ITEMS_PER_PAGE && (
                  <div className="text-center text-[11px] text-gray-400 py-4">
                    已显示全部 {filteredHotItems.length} 条数据
                  </div>
                )}
              </>
            )}

            {!loading && hotItems.length === 0 && (
              <Card shadow="none" className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800">
                <CardBody className="p-8 text-center">
                  <div className="text-gray-400 text-[14px]">
                    <div className="text-4xl mb-2">📭</div>
                    <div>暂无热点数据</div>
                  </div>
                </CardBody>
              </Card>
            )}

            {!loading && hotItems.length > 0 && filteredHotItems.length === 0 && (
              <Card shadow="none" className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800">
                <CardBody className="p-8 text-center">
                  <div className="text-gray-400 text-[14px]">
                    <div className="text-4xl mb-2">🔍</div>
                    <div>该平台暂无数据</div>
                  </div>
                </CardBody>
              </Card>
            )}
          </>
        )}

        {activeTab === "monitor" && (
          <>
            <div className="text-[12px] text-gray-500 px-1">
              最后更新: {lastMonitorUpdate.toLocaleTimeString()} · 每{monitorInterval}分钟自动刷新
            </div>

            <Card radius="lg" className="border-none bg-sky-50 dark:bg-sky-950">
              <CardBody className="p-2 text-[12px] text-sky-700 dark:text-sky-300">
                在这里按平台查看已添加的监控账号动态；点击右上角“账号监控管理”可新增、删除或启停监控对象。
              </CardBody>
            </Card>

            <div className="flex flex-wrap gap-2 pb-1">
              <Button
                size="sm"
                variant={activeMonitorPlatform === 'all' ? 'solid' : 'flat'}
                color={activeMonitorPlatform === 'all' ? 'primary' : 'default'}
                onPress={() => setActiveMonitorPlatform('all')}
                className="text-[13px]"
              >
                全部平台
              </Button>
              {monitorPlatforms.map((platform) => (
                <Button
                  key={platform}
                  size="sm"
                  variant={activeMonitorPlatform === platform ? 'solid' : 'flat'}
                  color={activeMonitorPlatform === platform ? 'primary' : 'default'}
                  onPress={() => setActiveMonitorPlatform(platform)}
                  className="min-w-0 px-2 text-[13px]"
                >
                  {platform === 'twitter' ? (
                    <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
                      <img src="/platforms/x.png" alt="X" className="w-4 h-4 rounded-sm object-cover" />
                      <span className="truncate">Twitter</span>
                    </span>
                  ) : platform === 'weibo' ? (
                    <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
                      <img src="/platforms/weibo.png" alt="微博" className="w-4 h-4 rounded-sm object-cover" />
                      <span className="truncate">微博</span>
                    </span>
                  ) : platform === 'youtube' ? (
                    <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
                      <img src="/platforms/youtube.png" alt="YouTube" className="w-4 h-4 rounded-sm object-cover" />
                      <span className="truncate">YouTube</span>
                    </span>
                  ) : platform === 'zhihu' ? (
                    <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
                      <img src="/platforms/zhihu.png" alt="知乎" className="w-4 h-4 rounded-sm object-cover" />
                      <span className="truncate">知乎</span>
                    </span>
                  ) : platform === 'reddit' ? (
                    <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
                      <img src="/platforms/reddit.png" alt="Reddit" className="w-4 h-4 rounded-sm object-cover" />
                      <span className="truncate">Reddit</span>
                    </span>
                  ) : (
                    platform
                  )}
                </Button>
              ))}
            </div>

            {filteredMonitorAccounts.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {filteredMonitorAccounts.map((account) => (
                  <Chip
                    key={account.id}
                    variant={selectedMonitorAccountId === account.id ? 'solid' : 'flat'}
                    color={selectedMonitorAccountId === account.id ? 'primary' : 'default'}
                    size="sm"
                    onClick={() => setSelectedMonitorAccountId(account.id)}
                    className="cursor-pointer"
                  >
                    {account.accountName}
                  </Chip>
                ))}
              </div>
            )}

            {selectedMonitorAccount && (
              <div className="flex items-center justify-between text-[12px] text-gray-500 px-1">
                <span>
                  {selectedMonitorAccount.accountName} 的监控动态
                </span>
                <Button
                  size="sm"
                  variant="flat"
                  isIconOnly
                  isLoading={monitorLoading}
                  onPress={loadMonitorData}
                  className="h-6 w-6 min-w-6 text-[13px]"
                >
                  🔄
                </Button>
              </div>
            )}

            <AccountPostList
              posts={filteredMonitorPosts}
              loading={monitorLoading}
              readItems={readItems}
              onMarkAsRead={handleMarkAsRead}
              favoriteItems={favoriteItems}
              onAddFavorite={handleAddFavorite}
              onRemoveFavorite={handleRemoveFavorite}
            />
          </>
        )}

        {activeTab === "search" && <PlatformSearch />}

        {activeTab === "favorite" && (
          <>
            <Card radius="lg" className="border-none bg-rose-50 dark:bg-rose-950">
              <CardBody className="p-2 text-[12px] text-rose-700 dark:text-rose-300">
                这里用于集中查看你收藏的重要新闻、监控动态与检索结果，方便后续追踪和回看。
              </CardBody>
            </Card>
            <FavoriteList
              favorites={favoriteItems}
              onRemoveFavorite={handleRemoveFavorite}
            />
          </>
        )}

        {activeTab === "history" && (
          <>
            <Card radius="lg" className="border-none bg-violet-50 dark:bg-violet-950">
              <CardBody className="p-2 text-[12px] text-violet-700 dark:text-violet-300">
                这里记录热点新闻、账号监控与平台监控的历史快照，便于回溯过去的舆情变化和信息轨迹。
              </CardBody>
            </Card>
            <HistoryList
              records={historyRecords}
              onRefresh={loadHistory}
            />
          </>
        )}

        {activeTab === "settings" && (
          <UnifiedSettings
            onSave={async () => {
              await loadKeywordSettings();
              await loadMonitorInterval();
              await loadHistory();
            }}
          />
        )}
      </div>

      {/* 账号管理弹窗 */}
      <AccountManagement
        isOpen={showAccountManagement}
        onClose={() => setShowAccountManagement(false)}
        onAccountsChange={async () => {
          await loadMonitoredAccounts();
          await loadMonitorData();
        }}
      />

    </div>
  );
}

export default App;
