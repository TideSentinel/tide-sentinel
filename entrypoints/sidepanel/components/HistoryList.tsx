import { useState } from 'react';
import { Card, CardBody, Chip, Button } from '@heroui/react';
import type { HistoryRecord } from '../types/history';
import type { HotItem } from '../types';
import type { AccountPost } from '../types/monitor';
import type { SearchHistoryItem } from '../types/history';
import { openSafeUrl } from '../utils/openUrl';

interface HistoryListProps {
  records: HistoryRecord[];
  onRefresh: () => void;
}

export default function HistoryList({ records, onRefresh }: HistoryListProps) {
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set());
  const [expandedRecords, setExpandedRecords] = useState<Set<string>>(new Set());
  const [selectedType, setSelectedType] = useState<'all' | 'hot' | 'monitor' | 'search'>('all');

  if (records.length === 0) {
    return (
      <Card radius="lg" shadow="sm" className="border-none bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm">
        <CardBody className="p-8 text-center">
          <div className="text-gray-400 text-[13px]">
            <div className="text-4xl mb-2">📚</div>
            <div className="mb-1">暂无历史记录</div>
            <div className="text-[11px]">历史记录会在每次刷新数据时自动保存</div>
          </div>
        </CardBody>
      </Card>
    );
  }

  // 按日期分组
  const groupedByDate = records.reduce((acc, record) => {
    if (selectedType !== 'all' && record.type !== selectedType) {
      return acc;
    }
    if (!acc[record.date]) {
      acc[record.date] = [];
    }
    acc[record.date].push(record);
    return acc;
  }, {} as Record<string, HistoryRecord[]>);

  const sortedDates = Object.keys(groupedByDate).sort((a, b) => b.localeCompare(a));

  const toggleDate = (date: string) => {
    const newExpanded = new Set(expandedDates);
    if (newExpanded.has(date)) {
      newExpanded.delete(date);
    } else {
      newExpanded.add(date);
    }
    setExpandedDates(newExpanded);
  };

  const toggleRecord = (recordId: string) => {
    const nextExpanded = new Set(expandedRecords);
    if (nextExpanded.has(recordId)) {
      nextExpanded.delete(recordId);
    } else {
      nextExpanded.add(recordId);
    }
    setExpandedRecords(nextExpanded);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (dateStr === today.toISOString().split('T')[0]) {
      return '今天';
    } else if (dateStr === yesterday.toISOString().split('T')[0]) {
      return '昨天';
    } else {
      return date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  const handleItemClick = (item: HotItem | AccountPost) => {
    if ('url' in item && item.url) {
      openSafeUrl(item.url);
    }
  };

  const platformEmojis: Record<string, string> = {
    twitter: '🐦',
    weibo: '📱',
    instagram: '📷',
    youtube: '📺',
    zhihu: '📘',
  };

  const renderItem = (item: HotItem | AccountPost | SearchHistoryItem, type: 'hot' | 'monitor' | 'search') => {
    if (type === 'hot') {
      const hotItem = item as HotItem;
      return (
        <Card
          key={hotItem.id}
          isPressable
          isHoverable
          radius="lg"
          shadow="none"
          className="border-none bg-gray-50/60 dark:bg-gray-700/60 mb-1"
          onPress={() => handleItemClick(hotItem)}
        >
          <CardBody className="p-2">
            <h4 className="text-[12px] font-medium text-gray-900 dark:text-gray-100 line-clamp-2">
              {hotItem.title}
            </h4>
            <div className="flex items-center gap-2 mt-1">
              <Chip size="sm" variant="flat" color="secondary" className="text-[10px] h-4">
                {hotItem.platform}
              </Chip>
              {hotItem.extra?.hot_value && (
                <span className="text-[10px] text-orange-500">
                  🔥 {Number(hotItem.extra.hot_value).toLocaleString()}
                </span>
              )}
            </div>
          </CardBody>
        </Card>
      );
    } else if (type === 'monitor') {
      const post = item as AccountPost;
      return (
        <Card
          key={post.id}
          isPressable
          isHoverable
          radius="lg"
          shadow="none"
          className="border-none bg-gray-50/60 dark:bg-gray-700/60 mb-1"
          onPress={() => handleItemClick(post)}
        >
          <CardBody className="p-2">
            <Chip size="sm" variant="flat" color="primary" className="text-[10px] h-4 mb-1">
              {platformEmojis[post.platform] || '📌'} {post.accountName}
            </Chip>
            <p className="text-[12px] text-gray-700 dark:text-gray-300 line-clamp-2">
              {post.content}
            </p>
          </CardBody>
        </Card>
      );
    } else {
      const searchItem = item as SearchHistoryItem;
      return (
        <Card
          key={`${searchItem.platform}-${searchItem.keyword}-${searchItem.id}`}
          isPressable
          isHoverable
          radius="lg"
          shadow="none"
          className="border-none bg-gray-50/60 dark:bg-gray-700/60 mb-1"
          onPress={() => handleItemClick(searchItem as any)}
        >
          <CardBody className="p-2">
            <div className="flex items-center gap-2 mb-1">
              <Chip size="sm" variant="flat" color="warning" className="text-[10px] h-4">
                🔎 {searchItem.keyword}
              </Chip>
              <Chip size="sm" variant="flat" className="text-[10px] h-4">
                {platformEmojis[searchItem.platform] || '📌'} {searchItem.platform}
              </Chip>
            </div>
            <h4 className="text-[12px] font-medium text-gray-900 dark:text-gray-100 line-clamp-2">
              {searchItem.title}
            </h4>
            {searchItem.content && (
              <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">
                {searchItem.content}
              </p>
            )}
          </CardBody>
        </Card>
      );
    }
  };

  return (
    <div className="space-y-2">
      {/* 筛选按钮 */}
      <div className="flex gap-2">
        <Button
          size="sm"
          radius="lg"
          variant={selectedType === 'all' ? 'solid' : 'flat'}
          color={selectedType === 'all' ? 'primary' : 'default'}
          className="text-[11px]"
          onPress={() => setSelectedType('all')}
        >
          全部
        </Button>
        <Button
          size="sm"
          radius="lg"
          variant={selectedType === 'hot' ? 'solid' : 'flat'}
          color={selectedType === 'hot' ? 'primary' : 'default'}
          className="text-[11px]"
          onPress={() => setSelectedType('hot')}
        >
          热点新闻
        </Button>
        <Button
          size="sm"
          radius="lg"
          variant={selectedType === 'monitor' ? 'solid' : 'flat'}
          color={selectedType === 'monitor' ? 'primary' : 'default'}
          className="text-[11px]"
          onPress={() => setSelectedType('monitor')}
        >
          账号监控
        </Button>
        <Button
          size="sm"
          radius="lg"
          variant={selectedType === 'search' ? 'solid' : 'flat'}
          color={selectedType === 'search' ? 'primary' : 'default'}
          className="text-[11px]"
          onPress={() => setSelectedType('search')}
        >
          平台监控
        </Button>
      </div>

      {/* 日期分组列表 */}
      <div className="space-y-2">
        {sortedDates.map((date) => {
          const dateRecords = groupedByDate[date];
          const isExpanded = expandedDates.has(date);
          const totalItems = dateRecords.reduce((sum, r) => sum + r.itemCount, 0);

          return (
            <Card key={date} radius="lg" shadow="sm" className="border-none bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm">
              <CardBody className="p-0">
                {/* 日期头部 */}
                <div
                  className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors"
                  onClick={() => toggleDate(date)}
                >
                  <div>
                    <div className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">
                      {formatDate(date)}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      {dateRecords.length} 次记录 · {totalItems} 条内容
                    </div>
                  </div>
                  <span className="text-gray-400 text-[12px]">
                    {isExpanded ? '▼' : '▶'}
                  </span>
                </div>

                {/* 展开的记录 */}
                {isExpanded && (
                  <div className="px-3 pb-3 space-y-2">
                    {dateRecords.map((record) => (
                      <div key={record.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-gray-500">{formatTime(record.timestamp)}</span>
                          <div className="flex items-center gap-2">
                            <Chip size="sm" variant="flat" className="text-[10px] h-4">
                               {record.type === 'hot' ? '🔥 热点' : record.type === 'monitor' ? '👁️ 监控' : '🔎 平台监控'}
                               {record.platform && ` · ${record.platform}`}
                             </Chip>
                            <span className="text-gray-400">{record.itemCount} 条</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          {record.data.length === 0 ? (
                            <div className="text-center text-[11px] text-gray-400 py-2">
                              暂无数据
                            </div>
                          ) : (
                            <>
                              {(record.data as any[]).slice(0, expandedRecords.has(record.id) ? record.data.length : 5).map((item) =>
                                renderItem(item, record.type)
                              )}
                              {record.data.length > 5 && (
                                <div className="flex justify-center pt-1">
                                  <Button
                                    size="sm"
                                    variant="flat"
                                    className="text-[11px]"
                                    onPress={() => toggleRecord(record.id)}
                                  >
                                    {expandedRecords.has(record.id)
                                      ? '收起后续记录'
                                      : `查看全部后续 ${record.data.length - 5} 条记录`}
                                  </Button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
