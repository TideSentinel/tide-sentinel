import { useState } from 'react';
import { Card, CardBody, Chip, Button, Modal, ModalContent, ModalHeader, ModalBody } from '@heroui/react';
import type { HotItem } from '../types';
import type { AccountPost } from '../types/monitor';
import { openSafeUrl } from '../utils/openUrl';

export interface FavoriteItem {
  id: string;
  type: 'hot' | 'monitor';
  data: HotItem | AccountPost;
  favoritedAt: string;
}

interface FavoriteListProps {
  favorites: FavoriteItem[];
  onRemoveFavorite: (itemId: string) => void;
}

export default function FavoriteList({ favorites, onRemoveFavorite }: FavoriteListProps) {
  const [detailPost, setDetailPost] = useState<AccountPost | null>(null);
  const [detailHotItem, setDetailHotItem] = useState<HotItem | null>(null);
  if (favorites.length === 0) {
    return (
      <Card radius="lg" shadow="sm" className="border-none bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm">
        <CardBody className="p-8 text-center">
          <div className="text-gray-400 text-[13px]">
            <div className="text-4xl mb-2">⭐</div>
            <div className="mb-1">暂无收藏内容</div>
            <div className="text-[11px]">点击热点或动态右侧的 ⭐ 图标即可收藏</div>
          </div>
        </CardBody>
      </Card>
    );
  }

  const handleItemClick = (item: FavoriteItem) => {
    const url = item.type === 'hot'
      ? (item.data as HotItem).url
      : (item.data as AccountPost).url;

    if (url) {
      openSafeUrl(url);
    }
  };

  const handleRemoveFavorite = (itemId: string) => {
    onRemoveFavorite(itemId);
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const platformEmojis: Record<string, string> = {
    twitter: '🐦',
    weibo: '📱',
    instagram: '📷',
    youtube: '📺',
    zhihu: '📘',
    reddit: '👽',
  };

  const platformIcons: Record<string, string> = {
    twitter: '/platforms/x.png',
    weibo: '/platforms/weibo.png',
    youtube: '/platforms/youtube.png',
    zhihu: '/platforms/zhihu.png',
    reddit: '/platforms/reddit.png',
  };

  const displayActorName = (post: AccountPost) => post.actorName || post.accountName;

  const getZhihuTargetTypeLabel = (targetType?: string) => {
    switch (targetType) {
      case 'answer':
        return '回答';
      case 'article':
        return '文章';
      case 'pin':
        return '想法';
      case 'zvideo':
        return '视频';
      case 'question':
        return '问题';
      default:
        return targetType || '';
    }
  };

  return (
    <div className="space-y-2 w-full">
      {favorites.map((item) => {
        if (item.type === 'hot') {
          const hotItem = item.data as HotItem;
          return (
            <Card
              key={item.id}
              isPressable
              isHoverable
              radius="lg"
              shadow="sm"
              className="w-full border-none bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm"
              onPress={() => handleItemClick(item)}
            >
              <CardBody className="p-3 w-full">
                <div className="flex gap-3 w-full">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[15px] bg-gradient-to-br from-yellow-400 to-orange-500">
                      ⭐
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[13px] font-medium text-gray-900 dark:text-gray-100 line-clamp-2 leading-[1.5]">
                      {hotItem.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-2 flex-wrap w-full">
                      <Chip size="sm" variant="flat" color="secondary" className="text-[11px] h-5">
                        {hotItem.platform}
                      </Chip>
                      {hotItem.extra?.hot_value && (
                        <span className="text-[11px] text-orange-500 font-medium">
                          🔥 {Number(hotItem.extra.hot_value).toLocaleString()}
                        </span>
                      )}
                        <span className="text-[11px] text-gray-400">
                          {formatTime(item.favoritedAt)}
                        </span>
                      </div>
                      <div className="mt-2 flex justify-end" onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="flat"
                          color="primary"
                          className="text-[12px]"
                          onPress={() => setDetailHotItem(hotItem)}
                        >
                          查看详情
                        </Button>
                      </div>
                    </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="light"
                      className="flex-shrink-0 text-gray-400 hover:text-red-500"
                      onPress={() => handleRemoveFavorite(item.id)}
                    >
                      ✕
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          );
        } else {
          const post = item.data as AccountPost;

          return (
            <Card
              key={item.id}
              isPressable
              isHoverable
              radius="lg"
              shadow="sm"
              className="w-full border-none bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm relative"
              onPress={() => handleItemClick(item)}
            >
              <CardBody className="p-3 w-full">
                <div className="flex justify-between items-start gap-2 mb-2 w-full pr-8">
                  <div className="flex flex-col gap-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      {post.accountAvatar && (
                        <img src={post.accountAvatar} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
                      )}
                      <div className="min-w-0">
                        <Chip size="sm" variant="flat" color="primary" className="text-[11px] h-5 flex-shrink-0 w-fit">
                          <span className="inline-flex items-center gap-1.5">
                            {platformIcons[post.platform] ? (
                              <img src={platformIcons[post.platform]} alt={post.platform} className="w-3.5 h-3.5 rounded-sm object-cover" />
                            ) : (
                              <span>{platformEmojis[post.platform] || '📌'}</span>
                            )}
                            <span>{displayActorName(post)}</span>
                          </span>
                        </Chip>
                        <span className="text-[10px] text-gray-400 pl-1 block">@{post.accountId}</span>
                      </div>
                    </div>
                    {post.actionLabel && (
                      <div className="text-[11px] text-gray-500 pl-1 flex flex-wrap gap-1">
                        <span>{displayActorName(post)}</span>
                        <span>{post.actionLabel}</span>
                        {post.targetType && <span>· {post.platform === 'zhihu' ? getZhihuTargetTypeLabel(post.targetType) : post.targetType}</span>}
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] text-gray-400 flex-shrink-0">{formatTime(item.favoritedAt)}</span>
                </div>
                <p className="text-[13px] text-gray-700 dark:text-gray-300 line-clamp-3 mb-2 w-full">
                  {post.content}
                </p>
                {(post.questionTitle || post.authorName) && (
                  <div className="flex flex-wrap gap-3 text-[11px] text-gray-500 mb-2 w-full">
                    {post.questionTitle && <span>问题：{post.questionTitle}</span>}
                    {post.authorName && <span>作者：{post.authorName}</span>}
                  </div>
                )}
                {(post.likes !== undefined || post.comments !== undefined || post.retweets !== undefined || post.duration || post.views) && (
                  <div className="flex items-center gap-3 text-[11px] text-gray-500 w-full flex-wrap">
                    {post.duration && <span>⏱️ {post.duration}</span>}
                    {post.views && <span>👁️ {post.views}</span>}
                    {post.likes !== undefined && <span>❤️ {post.likes}</span>}
                    {post.comments !== undefined && <span>💬 {post.comments}</span>}
                    {post.retweets !== undefined && <span>🔄 {post.retweets}</span>}
                    {post.mediaUrls && post.mediaUrls.length > 0 && <span>📎 {post.mediaUrls.length}</span>}
                  </div>
                )}
                <div className="mt-2 flex justify-end" onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="flat"
                    color="primary"
                    className="text-[12px]"
                    onPress={() => setDetailPost(post)}
                  >
                    查看详情
                  </Button>
                </div>
                <div className="absolute top-2 right-2" onClick={(e) => e.stopPropagation()}>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="light"
                    className="text-gray-400 hover:text-red-500"
                    onPress={() => handleRemoveFavorite(item.id)}
                  >
                    ✕
                  </Button>
                </div>
              </CardBody>
            </Card>
          );
        }
      })}

      <Modal isOpen={!!detailHotItem} onClose={() => setDetailHotItem(null)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">热点详情</ModalHeader>
          <ModalBody className="pb-4">
            {detailHotItem && (
              <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
                <div className="font-medium text-[14px] whitespace-pre-wrap break-words">{detailHotItem.title}</div>
                <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                  <span>平台：{detailHotItem.platform}</span>
                  {detailHotItem.rank && <span>排名：{detailHotItem.rank}</span>}
                  {detailHotItem.extra?.hot_value && <span>热度：{Number(detailHotItem.extra.hot_value).toLocaleString()}</span>}
                </div>
                {detailHotItem.url && (
                  <div className="flex justify-end">
                    <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(detailHotItem.url)}>
                      打开原文
                    </Button>
                  </div>
                )}
              </div>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>

      <Modal isOpen={!!detailPost} onClose={() => setDetailPost(null)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">收藏详情</ModalHeader>
          <ModalBody className="pb-4">
            {detailPost && (
              <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
                <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                  <span>{platformEmojis[detailPost.platform] || '📌'} {displayActorName(detailPost)}</span>
                  <span>@{detailPost.accountId}</span>
                </div>
                {detailPost.actionLabel && (
                  <div className="flex flex-wrap gap-2 text-[12px] text-gray-500">
                    <span>动作：{detailPost.actionLabel}</span>
                    {detailPost.targetType && <span>类型：{detailPost.platform === 'zhihu' ? getZhihuTargetTypeLabel(detailPost.targetType) : detailPost.targetType}</span>}
                  </div>
                )}
                <div className="whitespace-pre-wrap break-words text-[14px]">{detailPost.content}</div>
                {(detailPost.questionTitle || detailPost.authorName) && (
                  <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                    {detailPost.questionTitle && <span>问题：{detailPost.questionTitle}</span>}
                    {detailPost.authorName && <span>作者：{detailPost.authorName}</span>}
                  </div>
                )}
                <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                  {detailPost.duration && <span>⏱️ {detailPost.duration}</span>}
                  {detailPost.views && <span>👁️ {detailPost.views}</span>}
                  {detailPost.likes !== undefined && <span>❤️ {detailPost.likes}</span>}
                  {detailPost.comments !== undefined && <span>💬 {detailPost.comments}</span>}
                  {detailPost.retweets !== undefined && <span>🔄 {detailPost.retweets}</span>}
                </div>
                {detailPost.url && (
                  <div className="flex justify-end">
                    <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(detailPost.url)}>
                      打开原帖
                    </Button>
                  </div>
                )}
              </div>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </div>
  );
}
