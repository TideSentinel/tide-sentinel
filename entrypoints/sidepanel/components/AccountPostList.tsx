import { useState } from 'react';
import { Card, CardBody, Chip, Button, Skeleton, Modal, ModalContent, ModalHeader, ModalBody } from '@heroui/react';
import type { AccountPost } from '../types/monitor';
import type { FavoriteItem } from './FavoriteList';
import MediaDownloadModal from './MediaDownloadModal';
import { openSafeUrl } from '../utils/openUrl';

interface AccountPostListProps {
  posts: AccountPost[];
  loading: boolean;
  readItems: Set<string>;
  onMarkAsRead: (itemId: string) => void;
  favoriteItems: FavoriteItem[];
  onAddFavorite: (itemId: string, type: 'hot' | 'monitor', data: AccountPost) => void;
  onRemoveFavorite: (itemId: string) => void;
}

export default function AccountPostList({ posts, loading, readItems, onMarkAsRead, favoriteItems, onAddFavorite, onRemoveFavorite }: AccountPostListProps) {
  const [downloadPost, setDownloadPost] = useState<AccountPost | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [detailPost, setDetailPost] = useState<AccountPost | null>(null);
  const [redditMediaPost, setRedditMediaPost] = useState<AccountPost | null>(null);

  const handleCopyLink = (e: React.MouseEvent, post: AccountPost) => {
    e.stopPropagation();
    if (!post.url) return;
    navigator.clipboard.writeText(post.url);
    const itemId = `${post.platform}-${post.accountId}-${post.id}`;
    setCopiedId(itemId);
    setTimeout(() => setCopiedId(null), 1500);
  };
  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <Card key={i} radius="lg" shadow="sm">
            <CardBody className="p-3">
              <div className="flex gap-3">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/5 rounded-lg" />
                  <Skeleton className="h-3 w-full rounded-lg" />
                  <Skeleton className="h-3 w-4/5 rounded-lg" />
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    );
  }

  const postsArray = Array.isArray(posts) ? posts : [];

  if (postsArray.length === 0) {
    return (
      <Card radius="lg" shadow="sm" className="border-none bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm">
        <CardBody className="p-8 text-center">
          <div className="text-gray-400 text-[13px]">
            <div className="text-4xl mb-2">👁️</div>
            <div className="mb-1">暂无监控数据</div>
            <div className="text-[11px]">请先添加要监控的账号</div>
          </div>
        </CardBody>
      </Card>
    );
  }

  const handlePostClick = (post: AccountPost) => {
    const itemId = `${post.platform}-${post.accountId}-${post.id}`;
    onMarkAsRead(itemId);

    if (post.url) {
      openSafeUrl(post.url);
    }
  };

  const handleFavoriteClick = (post: AccountPost) => {
    const itemId = `${post.platform}-${post.accountId}-${post.id}`;
    const isFavorited = favoriteItems.some(fav => fav.id === itemId);

    if (isFavorited) {
      onRemoveFavorite(itemId);
    } else {
      onAddFavorite(itemId, 'monitor', post);
    }
  };

  const handleMediaOpen = (post: AccountPost) => {
    if (!post.mediaUrls || post.mediaUrls.length === 0) {
      return;
    }

    if (post.platform === 'reddit') {
      if (post.mediaUrls.length > 1) {
        setRedditMediaPost(post);
        return;
      }

      openSafeUrl(post.mediaUrls[0]);
      return;
    }

    setDownloadPost(post);
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString();
  };

  const platformEmojis: Record<string, string> = {
    twitter: '🐦',
    weibo: '📱',
    instagram: '📷',
    youtube: '📺',
    zhihu: '📘',
    reddit: '👽',
  };

  const getZhihuActionStyle = (action?: string) => {
    if (!action) {
      return { color: 'default' as const, label: '动态' };
    }

    if (action.includes('赞同')) {
      return { color: 'success' as const, label: '赞同了' };
    }
    if (action.includes('回答')) {
      return { color: 'primary' as const, label: '回答了' };
    }
    if (action.includes('关注')) {
      return { color: 'secondary' as const, label: '关注了' };
    }
    if (action.includes('发表') || action.includes('发布')) {
      return { color: 'warning' as const, label: action };
    }

    return { color: 'default' as const, label: action };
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

  const getSimpleMediaType = (url: string) => {
    const lowerUrl = url.toLowerCase();
    if (lowerUrl.includes('.mp4') || lowerUrl.includes('.mov') || lowerUrl.includes('.webm') || lowerUrl.includes('video')) {
      return '视频';
    }
    return '图片/链接';
  };

  // 检测媒体类型
  const getMediaType = (url: string): 'image' | 'video' | 'unknown' => {
    const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.m3u8'];
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];

    const lowerUrl = url.toLowerCase();

    if (videoExtensions.some(ext => lowerUrl.includes(ext))) {
      return 'video';
    }
    if (imageExtensions.some(ext => lowerUrl.includes(ext))) {
      return 'image';
    }

    // Twitter 特殊处理
    if (lowerUrl.includes('video') || lowerUrl.includes('tweet_video')) {
      return 'video';
    }
    if (lowerUrl.includes('media') || lowerUrl.includes('pbs.twimg.com')) {
      return 'image';
    }

    // 微博特殊处理
    if (lowerUrl.includes('sinaimg.cn') || lowerUrl.includes('weibo.com/p/')) {
      return 'image';
    }

    return 'unknown';
  };

  // 获取媒体图标
  const getMediaIcons = (post: AccountPost) => {
    // YouTube 平台不显示媒体图标（所有内容都是视频）
    if (post.platform === 'youtube') {
      return null;
    }

    const mediaUrls = post.mediaUrls;
    if (!mediaUrls || mediaUrls.length === 0) return null;

    const hasVideo = mediaUrls.some(url => getMediaType(url) === 'video');
    const hasImage = mediaUrls.some(url => getMediaType(url) === 'image');

    return (
      <div className="flex items-center gap-2">
        {hasImage && (
          <Chip size="sm" variant="flat" color="success" className="text-[11px] h-5">
            🖼️ 图片
          </Chip>
        )}
        {hasVideo && (
          <Chip size="sm" variant="flat" color="secondary" className="text-[11px] h-5">
            🎬 视频
          </Chip>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="space-y-2">
      {postsArray.map((post, index) => {
        const itemId = `${post.platform}-${post.accountId}-${post.id}`;
        const isRead = readItems.has(itemId);
        const isFavorited = favoriteItems.some(fav => fav.id === itemId);

        return (
          <Card
            key={post.id || index}
            isPressable
            isHoverable
            radius="lg"
            shadow="sm"
            className={`w-full border-none backdrop-blur-sm group ${
              isRead
                ? 'bg-gray-100/60 dark:bg-gray-700/60'
                : 'bg-white/60 dark:bg-gray-800/60'
            }`}
            onPress={() => handlePostClick(post)}
          >
            <CardBody className="p-3 w-full">
              <div className="flex justify-between items-start gap-2 mb-2 w-full">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    {post.accountAvatar && (
                      <img src={post.accountAvatar} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                      <Chip size="sm" variant="flat" color="primary" className="text-[11px] h-5 flex-shrink-0 w-fit">
                        {platformEmojis[post.platform] || '📌'} {displayActorName(post)}
                      </Chip>
                      <span className="text-[10px] text-gray-400 pl-1 block">@{post.accountId}</span>
                    </div>
                  </div>
                  {post.platform === 'zhihu' && post.actionLabel && (
                    <div className="flex items-center gap-2 pl-1 flex-wrap">
                      <Chip
                        size="sm"
                        variant="flat"
                        color={getZhihuActionStyle(post.actionLabel).color}
                        className="text-[11px] h-5"
                      >
                        {getZhihuActionStyle(post.actionLabel).label}
                      </Chip>
                      {post.targetType && (
                        <span className="text-[11px] text-gray-500">{getZhihuTargetTypeLabel(post.targetType)}</span>
                      )}
                    </div>
                  )}
                  {post.platform !== 'zhihu' && post.actionLabel && (
                    <div className="text-[11px] text-gray-500 pl-1 flex flex-wrap gap-1">
                      <span>{post.accountName}</span>
                      <span>{post.actionLabel}</span>
                      {post.targetType && <span>· {post.targetType}</span>}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <span className="text-[11px] text-gray-400">{formatTime(post.timestamp)}</span>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Button
                      isIconOnly size="sm" variant="light"
                      className={`text-[11px] ${copiedId === itemId ? 'text-green-500' : 'text-gray-400'}`}
                      onPress={(e) => handleCopyLink(e as any, post)}
                      title="复制链接"
                    >
                      {copiedId === itemId ? '✓' : '🔗'}
                    </Button>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Button
                      isIconOnly size="sm" variant="light"
                      className="text-gray-400"
                      onPress={() => handleMediaOpen(post)}
                      title={post.platform === 'reddit' ? '打开媒体' : '下载媒体'}
                    >
                      ⬇️
                    </Button>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Button
                      isIconOnly size="sm" variant="light"
                      className={`flex-shrink-0 ${isFavorited ? 'text-yellow-500' : 'text-gray-400'}`}
                      onPress={() => handleFavoriteClick(post)}
                    >
                      {isFavorited ? '⭐' : '☆'}
                    </Button>
                  </div>
                </div>
              </div>
              {post.platform === 'zhihu' && post.actionLabel && (
                <div className="flex items-start gap-2 mb-2 w-full">
                  <span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 shrink-0">
                    {displayActorName(post)}
                  </span>
                  <span className="text-[13px] font-medium text-primary">
                    {getZhihuActionStyle(post.actionLabel).label}
                  </span>
                </div>
              )}
              <p className="text-[13px] text-gray-700 dark:text-gray-300 line-clamp-3 mb-2 w-full">
                {post.content}
              </p>
              <div className="flex justify-end mb-2 w-full" onClick={(e) => e.stopPropagation()}>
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
              {(post.questionTitle || post.authorName) && (
                <div className="flex flex-wrap gap-3 text-[11px] text-gray-500 mb-2 w-full">
                  {post.questionTitle && <span>问题：{post.questionTitle}</span>}
                  {post.authorName && <span>作者：{post.authorName}</span>}
                </div>
              )}
              {/* 媒体图标 */}
              {getMediaIcons(post)}
              {(post.likes !== undefined || post.retweets !== undefined || post.comments !== undefined || post.duration || post.views) && (
                <div className="flex items-center gap-3 text-[11px] text-gray-500 w-full mt-2">
                  {post.duration && <span>⏱️ {post.duration}</span>}
                  {post.views && <span>👁️ {post.views}</span>}
                  {post.likes !== undefined && <span>❤️ {post.likes}</span>}
                  {post.comments !== undefined && <span>💬 {post.comments}</span>}
                  {post.retweets !== undefined && <span>🔄 {post.retweets}</span>}
                </div>
              )}
              {/* 悬停提示 */}
              <div className="hidden group-hover:flex items-center justify-center gap-1 mt-2 text-[11px] text-primary/70">
                <span>↗</span><span>点击跳转原帖</span>
              </div>
            </CardBody>
          </Card>
        );
      })}
    </div>

      <MediaDownloadModal
        isOpen={!!downloadPost}
        onClose={() => setDownloadPost(null)}
        mediaUrls={downloadPost?.mediaUrls ?? []}
      />

      <Modal isOpen={!!detailPost} onClose={() => setDetailPost(null)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">帖子详情</ModalHeader>
          <ModalBody className="pb-4">
            {detailPost && (
              <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
                <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                  <span>{platformEmojis[detailPost.platform] || '📌'} {displayActorName(detailPost)}</span>
                  <span>@{detailPost.accountId}</span>
                  <span>{formatTime(detailPost.timestamp)}</span>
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
                {(detailPost.likes !== undefined || detailPost.comments !== undefined || detailPost.retweets !== undefined || detailPost.views) && (
                  <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                    {detailPost.likes !== undefined && <span>❤️ {detailPost.likes}</span>}
                    {detailPost.comments !== undefined && <span>💬 {detailPost.comments}</span>}
                    {detailPost.retweets !== undefined && <span>🔄 {detailPost.retweets}</span>}
                    {detailPost.views && <span>👁️ {detailPost.views}</span>}
                  </div>
                )}
                {detailPost.mediaUrls && detailPost.mediaUrls.length > 0 && (
                  <div className="flex justify-end">
                    <Button size="sm" variant="flat" color="primary" onPress={() => handleMediaOpen(detailPost)}>
                      {detailPost.platform === 'reddit' ? '打开媒体' : '查看媒体'}
                    </Button>
                  </div>
                )}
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

      <Modal isOpen={!!redditMediaPost} onClose={() => setRedditMediaPost(null)} size="lg" scrollBehavior="inside">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">打开 Reddit 媒体</ModalHeader>
          <ModalBody className="pb-4">
            {redditMediaPost && (
              <div className="space-y-3">
                <div className="text-[12px] text-gray-500">
                  该帖子包含多个媒体资源，请选择要打开的内容。
                </div>
                <div className="space-y-2">
                  {redditMediaPost.mediaUrls?.map((url, index) => (
                    <Button
                      key={url}
                      variant="flat"
                      className="w-full justify-between text-[12px]"
                      onPress={() => openSafeUrl(url)}
                    >
                      <span>{getSimpleMediaType(url)} {index + 1}</span>
                      <span className="text-gray-400 truncate max-w-[180px]">{url}</span>
                    </Button>
                  ))}
                </div>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    color="primary"
                    variant="flat"
                    onPress={() => {
                      redditMediaPost.mediaUrls?.forEach((url) => openSafeUrl(url));
                    }}
                  >
                    全部打开
                  </Button>
                </div>
              </div>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}
