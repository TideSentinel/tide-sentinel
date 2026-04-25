import React, { useState } from 'react';
import { Card, CardBody, Button } from '@heroui/react';
import type { HotItem } from '../types';

interface HotNewsItemProps {
  item: HotItem;
  index: number;
  isFavorited: boolean;
  onItemClick: (url: string) => void;
  onToggleFavorite: (itemId: string, item: HotItem, isFavorited: boolean) => void;
}

const platformImages: Record<string, string> = {
  weibo: '/platforms/weibo.png',
  zhihu: '/platforms/zhihu.png',
  douyin: '/platforms/douyin.png',
  baidu: '/platforms/baidu.png',
  tieba: '/platforms/baidu.png',
  toutiao: '/platforms/toutiao.png',
  twitter: '/platforms/x.png',
  x: '/platforms/x.png',
  reddit: '/platforms/reddit.png',
  youtube: '/platforms/youtube.png',
  douban: '/platforms/douban.png',
  hupu: '/platforms/hupu.png',
  ifeng: '/platforms/ifeng.png',
  thepaper: '/platforms/pengpai.png',
  pengpai: '/platforms/pengpai.png',
  kuaishou: '/platforms/kuaishou.png',
  renminwang: '/platforms/renminwang.png',
};

// 前3名左侧竖条颜色
const rankAccent = ['bg-gradient-to-b from-red-500 to-orange-400', 'bg-gradient-to-b from-orange-400 to-yellow-300', 'bg-gradient-to-b from-yellow-400 to-amber-300'];

// 前3名排名徽章样式
const rankBadge = [
  'bg-gradient-to-br from-red-500 to-orange-400 text-white shadow-sm shadow-red-200',
  'bg-gradient-to-br from-orange-400 to-yellow-300 text-white shadow-sm shadow-orange-200',
  'bg-gradient-to-br from-yellow-400 to-amber-300 text-white shadow-sm shadow-yellow-200',
];

const HotNewsItem = React.memo(({ item, index, isFavorited, onItemClick, onToggleFavorite }: HotNewsItemProps) => {
  const itemId = `hot-${item.id || index}`;
  const [copied, setCopied] = useState(false);
  const isTop3 = index < 3;
  const normalizedPlatform = item.platform?.toLowerCase?.() || '';
  const platformImage = platformImages[normalizedPlatform];

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!item.url) return;
    navigator.clipboard.writeText(item.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Card
      shadow="none"
      className="w-full border border-gray-100 dark:border-gray-800 overflow-hidden group
        transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-gray-200
        dark:hover:border-gray-700 bg-white dark:bg-slate-900"
    >
      <CardBody className="p-0 w-full cursor-pointer" onClick={() => onItemClick(item.url)}>
        <div className="flex w-full">
          {/* 左侧热度竖条 */}
          <div className={`w-1 flex-shrink-0 ${isTop3 ? rankAccent[index] : 'bg-gray-100 dark:bg-gray-800'}`} />

          <div className="flex gap-3 p-3 flex-1 min-w-0">
            {/* 排名徽章 */}
            <div className={`flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-[12px] font-black
              ${isTop3 ? rankBadge[index] : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'}`}
            >
              {index + 1}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className={`text-[13px] font-semibold leading-snug
                ${isTop3 ? 'text-slate-900 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300'}`}
              >
                {item.title}
              </h3>

              <div className="flex items-center justify-between mt-1.5 w-full">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-400 min-w-0">
                    {platformImage ? (
                      <img src={platformImage} alt={item.platform} className="w-3.5 h-3.5 rounded-sm object-cover flex-shrink-0" />
                    ) : (
                      <span className="flex-shrink-0">🔥</span>
                    )}
                    <span className="truncate">{item.platform}</span>
                  </span>
                  {item.extra?.hot_value && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950 text-orange-500 font-medium">
                      🔥 {item.extra.hot_value}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div onClick={(e) => e.stopPropagation()}>
                    <Button isIconOnly size="sm" variant="light"
                      className={`h-6 w-6 min-w-6 text-[11px] ${copied ? 'text-green-500' : 'text-gray-400'}`}
                      onPress={handleCopy as any}
                    >
                      {copied ? '✓' : '🔗'}
                    </Button>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Button isIconOnly size="sm" variant="light"
                      className={`h-6 w-6 min-w-6 ${isFavorited ? 'text-yellow-500' : 'text-gray-400'}`}
                      onPress={() => onToggleFavorite(itemId, item, isFavorited)}
                    >
                      {isFavorited ? '⭐' : '☆'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 悬停跳转提示 */}
        <div className="hidden group-hover:flex items-center justify-center gap-1 pb-1.5 text-[10px] text-primary/60">
          <span>↗</span><span>点击跳转原文</span>
        </div>
      </CardBody>
    </Card>
  );
});

HotNewsItem.displayName = 'HotNewsItem';
export default HotNewsItem;
