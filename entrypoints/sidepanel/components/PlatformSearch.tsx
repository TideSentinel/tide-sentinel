import { useState, useEffect } from 'react';
import { Card, CardBody, Button, Input, Chip, Spinner, Modal, ModalContent, ModalHeader, ModalBody } from '@heroui/react';
import { openSafeUrl } from '../utils/openUrl';
import { twitterSearchMonitor } from '../monitors/TwitterSearchMonitor';
import { weiboSearchMonitor } from '../monitors/WeiboSearchMonitor';
import { douyinSearchMonitor } from '../monitors/DouyinSearchMonitor';
import { xinhuaSearchMonitor } from '../monitors/XinhuaSearchMonitor';
import { toutiaoSearchMonitor } from '../monitors/ToutiaoSearchMonitor';
import { tiebaSearchMonitor } from '../monitors/TiebaSearchMonitor';
import { zhihuSearchMonitor } from '../monitors/ZhihuSearchMonitor';
import { redditSearchMonitor } from '../monitors/RedditSearchMonitor';
import type { TweetResult, WeiboPostResult, DouyinPostResult, XinhuaNewsResult, ToutiaoNewsResult, TiebaPostResult, ZhihuSearchResult, KeywordMonitorConfig } from '../types/search';
import type { RedditSearchResult } from '../types/search';
import type { HistoryRecord, SearchHistoryItem } from '../types/history';

function TweetCard({ tweet }: { tweet: TweetResult }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return `${Math.floor(diff / 60000)}分钟前`;
    if (h < 24) return `${h}小时前`;
    return `${Math.floor(h / 24)}天前`;
  };

  return (
    <>
      <Card
        shadow="none"
        onClick={() => openSafeUrl(tweet.link)}
        className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 w-full text-left cursor-pointer"
      >
        <CardBody className="p-3">
          <div className="flex gap-2">
            {tweet.author.avatar && (
              <img src={tweet.author.avatar} alt="" className="w-8 h-8 rounded-full flex-shrink-0 object-cover" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 text-[13px] flex-wrap">
                <span className="font-semibold truncate max-w-[100px]">{tweet.author.name}</span>
                <span className="text-gray-400 truncate">@{tweet.author.handle}</span>
                <span className="text-gray-400 ml-auto flex-shrink-0">{timeAgo(tweet.created_at)}</span>
              </div>
              <p className="text-[14px] mt-1 leading-relaxed line-clamp-4 break-words">{tweet.text}</p>
              {tweet.media.length > 0 && (
                <div className="mt-2 flex gap-1 flex-wrap">
                  {tweet.media.slice(0, 4).map((m, i) =>
                    m.type === 'photo' ? (
                      <img key={i} src={m.url} alt="" className="h-16 w-16 object-cover rounded" />
                    ) : (
                      <div key={i} className="h-16 w-16 bg-gray-200 dark:bg-gray-700 rounded flex items-center justify-center text-xl">▶</div>
                    )
                  )}
                </div>
              )}
              <div className="flex gap-3 mt-2 text-[12px] text-gray-400">
                <span>❤️ {tweet.stats.likes}</span>
                <span>🔁 {tweet.stats.retweets}</span>
                <span>💬 {tweet.stats.replies}</span>
                <span>👁 {tweet.stats.views}</span>
              </div>
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="flat" color="primary" className="text-[12px]" onClick={(event) => { event.stopPropagation(); setDetailOpen(true); }}>
                  查看详情
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">Twitter 详情</ModalHeader>
          <ModalBody className="pb-4">
            <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
              <div className="font-medium text-[14px]">{tweet.text}</div>
              <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                <span>作者：{tweet.author.name}</span>
                <span>@{tweet.author.handle}</span>
                <span>时间：{timeAgo(tweet.created_at)}</span>
              </div>
              <div className="flex gap-3 text-[12px] text-gray-500">
                <span>❤️ {tweet.stats.likes}</span>
                <span>🔁 {tweet.stats.retweets}</span>
                <span>💬 {tweet.stats.replies}</span>
                <span>👁 {tweet.stats.views}</span>
              </div>
              <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(tweet.link)}>
                打开原帖
              </Button>
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

function WeiboPostCard({ post }: { post: WeiboPostResult }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return `${Math.floor(diff / 60000)}分钟前`;
    if (h < 24) return `${h}小时前`;
    return `${Math.floor(h / 24)}天前`;
  };

  return (
    <>
      <Card
        shadow="none"
        onClick={() => openSafeUrl(post.link)}
        className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 w-full text-left cursor-pointer"
      >
        <CardBody className="p-3">
          <div className="flex gap-2">
            {post.author.avatar && (
              <img src={post.author.avatar} alt="" className="w-8 h-8 rounded-full flex-shrink-0 object-cover" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 text-[13px] flex-wrap">
                <span className="font-semibold truncate max-w-[120px]">{post.author.name}</span>
                <span className="text-gray-400 ml-auto flex-shrink-0">{timeAgo(post.created_at)}</span>
              </div>
              <p className="text-[14px] mt-1 leading-relaxed line-clamp-4 break-words">{post.text}</p>
              {post.images.length > 0 && (
                <div className="mt-2 flex gap-1 flex-wrap">
                  {post.images.slice(0, 4).map((url, i) => (
                    <img key={i} src={url} alt="" className="h-16 w-16 object-cover rounded" />
                  ))}
                </div>
              )}
              <div className="flex gap-3 mt-2 text-[12px] text-gray-400">
                <span>❤️ {post.stats.likes}</span>
                <span>🔁 {post.stats.reposts}</span>
                <span>💬 {post.stats.comments}</span>
              </div>
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="flat" color="primary" className="text-[12px]" onClick={(event) => { event.stopPropagation(); setDetailOpen(true); }}>
                  查看详情
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">微博详情</ModalHeader>
          <ModalBody className="pb-4">
            <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
              <div className="font-medium text-[14px] whitespace-pre-wrap break-words">{post.text}</div>
              <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                <span>作者：{post.author.name}</span>
                <span>时间：{timeAgo(post.created_at)}</span>
              </div>
              <div className="flex gap-3 text-[12px] text-gray-500">
                <span>❤️ {post.stats.likes}</span>
                <span>🔁 {post.stats.reposts}</span>
                <span>💬 {post.stats.comments}</span>
              </div>
              <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(post.link)}>
                打开原帖
              </Button>
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

function DouyinPostCard({ post }: { post: DouyinPostResult }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return `${Math.floor(diff / 60000)}分钟前`;
    if (h < 24) return `${h}小时前`;
    return `${Math.floor(h / 24)}天前`;
  };

  const previewImages = post.mediaType === 'image' ? post.mediaUrls.slice(0, 4) : [];

  return (
    <>
      <Card
        shadow="none"
        onClick={() => openSafeUrl(post.link)}
        className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 w-full text-left cursor-pointer"
      >
        <CardBody className="p-3">
          <div className="flex gap-2">
            {post.author.avatar && (
              <img src={post.author.avatar} alt="" className="w-8 h-8 rounded-full flex-shrink-0 object-cover" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 text-[13px] flex-wrap">
                <span className="font-semibold truncate max-w-[120px]">{post.author.name}</span>
                <span className="text-gray-400 ml-auto flex-shrink-0">{timeAgo(post.created_at)}</span>
              </div>
              <p className="text-[14px] mt-1 leading-relaxed line-clamp-4 break-words">{post.text}</p>
              <div className="mt-2 text-[12px] text-gray-400 truncate">
                🎵 {post.music.title} - {post.music.author}
              </div>
              {post.mediaType === 'video' && post.cover && (
                <div className="mt-2">
                  <img src={post.cover} alt="" className="h-24 w-full object-cover rounded" />
                </div>
              )}
              {previewImages.length > 0 && (
                <div className="mt-2 flex gap-1 flex-wrap">
                  {previewImages.map((url, index) => (
                    <img key={index} src={url} alt="" className="h-16 w-16 object-cover rounded" />
                  ))}
                </div>
              )}
              <div className="flex gap-3 mt-2 text-[12px] text-gray-400">
                <span>❤️ {post.stats.likes}</span>
                <span>💬 {post.stats.comments}</span>
                <span>↗️ {post.stats.shares}</span>
              </div>
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="flat" color="primary" className="text-[12px]" onClick={(event) => { event.stopPropagation(); setDetailOpen(true); }}>
                  查看详情
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">抖音详情</ModalHeader>
          <ModalBody className="pb-4">
            <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
              <div className="font-medium text-[14px] whitespace-pre-wrap break-words">{post.text}</div>
              <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                <span>作者：{post.author.name}</span>
                <span>时间：{timeAgo(post.created_at)}</span>
                <span>音乐：{post.music.title}</span>
              </div>
              <div className="flex gap-3 text-[12px] text-gray-500">
                <span>❤️ {post.stats.likes}</span>
                <span>💬 {post.stats.comments}</span>
                <span>↗️ {post.stats.shares}</span>
              </div>
              {post.mediaType === 'video' && post.cover && (
                <div className="space-y-2">
                  <div className="text-[12px] text-gray-400">视频封面</div>
                  <img src={post.cover} alt="" className="w-full max-h-[320px] object-cover rounded" />
                </div>
              )}
              {post.mediaType === 'video' && post.mediaUrls[0] && (
                <div className="space-y-2">
                  <div className="text-[12px] text-gray-400">视频预览</div>
                  <video controls preload="metadata" poster={post.cover || undefined} className="w-full max-h-[320px] rounded bg-black">
                    <source src={post.mediaUrls[0]} />
                  </video>
                </div>
              )}
              {post.mediaType === 'image' && post.mediaUrls.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[12px] text-gray-400">图片预览</div>
                  <div className="grid grid-cols-2 gap-2">
                    {post.mediaUrls.map((url, index) => (
                      <button
                        key={index}
                        type="button"
                        className="overflow-hidden rounded border border-gray-200 dark:border-gray-700"
                        onClick={() => openSafeUrl(url)}
                      >
                        <img src={url} alt="" className="h-40 w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(post.link)}>
                打开原帖
              </Button>
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

function XinhuaNewsCard({ news }: { news: XinhuaNewsResult }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return `${Math.floor(diff / 60000)}分钟前`;
    if (h < 24) return `${h}小时前`;
    return `${Math.floor(h / 24)}天前`;
  };

  return (
    <>
      <Card
        shadow="none"
        onClick={() => openSafeUrl(news.link)}
        className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 w-full text-left cursor-pointer"
      >
        <CardBody className="p-3">
          <div className="flex gap-3">
            {news.image && (
              <img src={news.image} alt="" className="w-24 h-16 rounded object-cover flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[12px] text-gray-400 mb-1">
                <span className="font-medium text-red-500">新华网</span>
                <span>{timeAgo(news.created_at)}</span>
              </div>
              <p className="text-[14px] leading-relaxed line-clamp-3 break-words">{news.title || '无标题'}</p>
              <p className="text-[12px] text-gray-500 mt-1 line-clamp-2 break-words">{news.description}</p>
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="flat" color="primary" className="text-[12px]" onClick={(event) => { event.stopPropagation(); setDetailOpen(true); }}>
                  查看详情
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">新华网详情</ModalHeader>
          <ModalBody className="pb-4">
            <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
              <div className="font-medium text-[14px]">{news.title || '无标题'}</div>
              <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                <span>相对时间：{timeAgo(news.created_at)}</span>
                <span>发布时间：{news.publishedAt}</span>
              </div>
              <div className="whitespace-pre-wrap break-words">{news.description}</div>
              {news.image && <img src={news.image} alt="" className="w-full max-h-[320px] object-cover rounded" />}
              <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(news.link)}>
                打开原文
              </Button>
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

function ToutiaoNewsCard({ news }: { news: ToutiaoNewsResult }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return `${Math.floor(diff / 60000)}分钟前`;
    if (h < 24) return `${h}小时前`;
    return `${Math.floor(h / 24)}天前`;
  };

  return (
    <>
      <Card
        shadow="none"
        onClick={() => openSafeUrl(news.link)}
        className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 w-full text-left cursor-pointer"
      >
        <CardBody className="p-3">
          <div className="flex gap-3">
            {news.images[0] && (
              <img src={news.images[0]} alt="" className="w-24 h-16 rounded object-cover flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[12px] text-gray-400 mb-1 flex-wrap">
                <span className="font-medium text-red-500">今日头条</span>
                <span>{news.source}</span>
                <span>{timeAgo(news.created_at)}</span>
                {news.hasVideo && <span>🎬 视频</span>}
              </div>
              <p className="text-[14px] leading-relaxed line-clamp-2 break-words">{news.title || '无标题'}</p>
              <p className="text-[12px] text-gray-500 mt-1 line-clamp-2 break-words">{news.abstract}</p>
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="flat" color="primary" className="text-[12px]" onClick={(event) => { event.stopPropagation(); setDetailOpen(true); }}>
                  查看详情
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">今日头条详情</ModalHeader>
          <ModalBody className="pb-4">
            <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
              <div className="font-medium text-[14px]">{news.title || '无标题'}</div>
              <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                <span>来源：{news.source}</span>
                <span>时间：{timeAgo(news.created_at)}</span>
                {news.hasVideo && <span>类型：视频</span>}
              </div>
              <div className="whitespace-pre-wrap break-words">{news.abstract}</div>
              {news.images.length > 0 && <img src={news.images[0]} alt="" className="w-full max-h-[320px] object-cover rounded" />}
              <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(news.link)}>
                打开原帖
              </Button>
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

function TiebaPostCard({ post }: { post: TiebaPostResult }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return `${Math.floor(diff / 60000)}分钟前`;
    if (h < 24) return `${h}小时前`;
    return `${Math.floor(h / 24)}天前`;
  };

  return (
    <>
      <Card
        shadow="none"
        onClick={() => openSafeUrl(post.link)}
        className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 w-full text-left cursor-pointer"
      >
        <CardBody className="p-3">
          <div className="flex gap-3">
            {post.media.images[0] && (
              <img src={post.media.images[0]} alt="" className="w-24 h-16 rounded object-cover flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[12px] text-gray-400 mb-1 flex-wrap">
                <span className="font-medium text-blue-600">百度贴吧</span>
                <span>{post.user.nickname}</span>
                <span>{post.forum.name ? `${post.forum.name}吧` : '未知吧'}</span>
                <span>{timeAgo(post.created_at)}</span>
              </div>
              <p className="text-[14px] leading-relaxed line-clamp-2 break-words">{post.title || '无标题'}</p>
              <p className="text-[12px] text-gray-500 mt-1 line-clamp-2 break-words">{post.content || '无内容'}</p>
              <div className="flex gap-3 mt-2 text-[12px] text-gray-400">
                <span>💬 {post.replyCount}</span>
                <span>👍 {post.likeCount}</span>
                {post.media.images.length > 0 && <span>🖼️ {post.media.images.length}</span>}
                {post.media.videos.length > 0 && <span>📹 {post.media.videos.length}</span>}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                {(post.media.images.length > 0 || post.media.videos.length > 0) && (
                  <Button
                    size="sm"
                    variant="flat"
                    color="primary"
                    className="text-[12px]"
                    onClick={(event) => { event.stopPropagation(); setPreviewOpen(true); }}
                  >
                    预览媒体资源
                  </Button>
                )}
                <Button size="sm" variant="flat" color="primary" className="text-[12px] ml-auto" onClick={(event) => { event.stopPropagation(); setDetailOpen(true); }}>
                  查看详情
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">贴吧详情</ModalHeader>
          <ModalBody className="pb-4">
            <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
              <div className="font-medium text-[14px]">{post.title || '无标题'}</div>
              <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                <span>作者：{post.user.nickname}</span>
                <span>来自：{post.forum.name ? `${post.forum.name}吧` : '未知吧'}</span>
                <span>时间：{timeAgo(post.created_at)}</span>
              </div>
              <div className="whitespace-pre-wrap break-words">{post.content || '无内容'}</div>
              <div className="flex gap-3 text-[12px] text-gray-500">
                <span>💬 {post.replyCount}</span>
                <span>👍 {post.likeCount}</span>
              </div>
              <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(post.link)}>
                打开原帖
              </Button>
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
      <Modal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} size="3xl" scrollBehavior="inside">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">媒体资源预览</ModalHeader>
          <ModalBody className="pb-4">
            <div className="space-y-4">
              {post.media.images.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[13px] font-medium text-gray-600 dark:text-gray-300">图片</div>
                  <div className="grid grid-cols-2 gap-2">
                    {post.media.images.map((url, index) => (
                      <button
                        key={index}
                        type="button"
                        className="overflow-hidden rounded border border-gray-200 dark:border-gray-700"
                        onClick={() => openSafeUrl(url)}
                      >
                        <img src={url} alt="" className="h-40 w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {post.media.videos.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[13px] font-medium text-gray-600 dark:text-gray-300">视频</div>
                  <div className="space-y-3">
                    {post.media.videos.map((video, index) => (
                      <div key={index} className="overflow-hidden rounded border border-gray-200 dark:border-gray-700">
                        {video.url ? (
                          <video controls preload="metadata" poster={video.cover || undefined} className="w-full max-h-[320px] bg-black">
                            <source src={video.url} />
                          </video>
                        ) : video.cover ? (
                          <img src={video.cover} alt="" className="w-full max-h-[320px] object-cover" />
                        ) : (
                          <div className="flex h-32 items-center justify-center text-gray-400">无可预览视频</div>
                        )}
                        {video.url && (
                          <div className="p-2">
                            <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(video.url)}>
                              新窗口打开视频
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

function ZhihuResultCard({ item }: { item: ZhihuSearchResult }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return `${Math.floor(diff / 60000)}分钟前`;
    if (h < 24) return `${h}小时前`;
    return `${Math.floor(h / 24)}天前`;
  };

  return (
    <>
      <Card
        shadow="none"
        onClick={() => openSafeUrl(item.link)}
        className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 w-full text-left cursor-pointer"
      >
        <CardBody className="p-3">
          <div className="flex gap-3">
            {item.author.avatar && (
              <img src={item.author.avatar} alt="" className="w-8 h-8 rounded-full flex-shrink-0 object-cover" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[12px] text-gray-400 mb-1 flex-wrap">
                <span className="font-medium text-sky-600">知乎</span>
                <span>{item.author.name}</span>
                <span>{timeAgo(item.created_at)}</span>
                {item.hasVideo && <span>🎬 视频</span>}
              </div>
              <p className="text-[14px] leading-relaxed line-clamp-2 break-words">{item.title || '无标题'}</p>
              <p className="text-[12px] text-gray-500 mt-1 line-clamp-2 break-words">{item.content}</p>
              <div className="flex gap-3 mt-2 text-[12px] text-gray-400">
                <span>👍 {item.votes}</span>
                <span>💬 {item.comments}</span>
                {item.images.length > 0 && <span>🖼️ {item.images.length}</span>}
              </div>
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="flat" color="primary" className="text-[12px]" onClick={(event) => { event.stopPropagation(); setDetailOpen(true); }}>
                  查看详情
                </Button>
              </div>
            </div>
            {item.images[0] && (
              <img src={item.images[0]} alt="" className="w-20 h-14 rounded object-cover flex-shrink-0" />
            )}
          </div>
        </CardBody>
      </Card>
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">知乎详情</ModalHeader>
          <ModalBody className="pb-4">
            <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
              <div className="font-medium text-[14px]">{item.title || '无标题'}</div>
              <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                <span>作者：{item.author.name}</span>
                <span>时间：{timeAgo(item.created_at)}</span>
                {item.hasVideo && <span>类型：视频</span>}
              </div>
              <div className="whitespace-pre-wrap break-words">{item.content}</div>
              <div className="flex gap-3 text-[12px] text-gray-500">
                <span>👍 {item.votes}</span>
                <span>💬 {item.comments}</span>
              </div>
              {item.images[0] && <img src={item.images[0]} alt="" className="w-full max-h-[320px] object-cover rounded" />}
              <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(item.link)}>
                打开原帖
              </Button>
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

function RedditResultCard({ item }: { item: RedditSearchResult }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return `${Math.floor(diff / 60000)}分钟前`;
    if (h < 24) return `${h}小时前`;
    return `${Math.floor(h / 24)}天前`;
  };

  return (
    <>
      <Card shadow="none" onClick={() => openSafeUrl(item.post_url)} className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800 w-full text-left cursor-pointer">
        <CardBody className="p-3">
          <div className="flex gap-3">
            {item.media_url && item.type === 'image' && (
              <img src={item.media_url} alt="" className="w-20 h-14 rounded object-cover flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[12px] text-gray-400 mb-1 flex-wrap">
                <span className="font-medium text-orange-600">Reddit</span>
                <span>{item.subreddit}</span>
                <span>u/{item.author}</span>
                <span>{timeAgo(item.created_at)}</span>
              </div>
              <p className="text-[14px] leading-relaxed line-clamp-2 break-words">{item.title}</p>
              {!!item.content_preview && <p className="text-[12px] text-gray-500 mt-1 line-clamp-2">{item.content_preview}</p>}
              <div className="flex gap-3 mt-2 text-[12px] text-gray-400 flex-wrap">
                <span>👍 {item.score}</span>
                <span>💬 {item.comment_count}</span>
                <span>{item.type}</span>
                {!!item.flair && <span>🏷️ {item.flair}</span>}
              </div>
              {(item.title.length > 60 || item.content_preview.length > 80) && (
                <div className="mt-2 flex justify-end">
                  <Button
                    size="sm"
                    variant="flat"
                    color="primary"
                    className="text-[12px]"
                    onClick={(event) => { event.stopPropagation(); setDetailOpen(true); }}
                  >
                    查看详情
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardBody>
      </Card>
      <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)} size="2xl" scrollBehavior="inside" placement="center">
        <ModalContent>
          <ModalHeader className="text-[16px] font-bold">Reddit 详情</ModalHeader>
          <ModalBody className="pb-4">
            <div className="space-y-3 text-[13px] text-gray-700 dark:text-gray-300">
              <div>
                <div className="text-[12px] text-gray-400 mb-1">标题</div>
                <div className="font-medium text-[14px]">{item.title}</div>
              </div>
              <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                <span>社区：{item.subreddit}</span>
                <span>作者：u/{item.author}</span>
                <span>时间：{timeAgo(item.created_at)}</span>
              </div>
              <div className="flex flex-wrap gap-3 text-[12px] text-gray-500">
                <span>👍 {item.score}</span>
                <span>💬 {item.comment_count}</span>
                <span>类型：{item.type}</span>
                {!!item.flair && <span>🏷️ {item.flair}</span>}
              </div>
              {!!item.content_preview && (
                <div>
                  <div className="text-[12px] text-gray-400 mb-1">内容预览</div>
                  <div className="whitespace-pre-wrap break-words">{item.content_preview}</div>
                </div>
              )}
              {!!item.media_url && (
                <div>
                  <div className="text-[12px] text-gray-400 mb-1">媒体地址</div>
                  <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(item.media_url)}>
                    打开媒体
                  </Button>
                </div>
              )}
              <div>
                <div className="text-[12px] text-gray-400 mb-1">帖子链接</div>
                <Button size="sm" variant="flat" color="primary" onPress={() => openSafeUrl(item.post_url)}>
                  打开帖子
                </Button>
              </div>
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

export default function PlatformSearch() {
  const [activePlatform, setActivePlatform] = useState<'twitter' | 'weibo' | 'douyin' | 'xinhua' | 'toutiao' | 'tieba' | 'zhihu' | 'reddit'>('twitter');
  const [keywords, setKeywords] = useState<KeywordMonitorConfig[]>([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [twitterResults, setTwitterResults] = useState<Record<string, TweetResult[]>>({});
  const [weiboResults, setWeiboResults] = useState<Record<string, WeiboPostResult[]>>({});
  const [douyinResults, setDouyinResults] = useState<Record<string, DouyinPostResult[]>>({});
  const [xinhuaResults, setXinhuaResults] = useState<Record<string, XinhuaNewsResult[]>>({});
  const [toutiaoResults, setToutiaoResults] = useState<Record<string, ToutiaoNewsResult[]>>({});
  const [tiebaResults, setTiebaResults] = useState<Record<string, TiebaPostResult[]>>({});
  const [zhihuResults, setZhihuResults] = useState<Record<string, ZhihuSearchResult[]>>({});
  const [redditResults, setRedditResults] = useState<Record<string, RedditSearchResult[]>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [lastUpdate, setLastUpdate] = useState<Record<string, string>>({});
  const [searchErrors, setSearchErrors] = useState<Record<string, string>>({});
  const [hasCredential, setHasCredential] = useState(false);
  const [weiboLoggedIn, setWeiboLoggedIn] = useState(false);
  const [douyinReady, setDouyinReady] = useState(false);
  const [toutiaoReady, setToutiaoReady] = useState(false);
  const [tiebaReady, setTiebaReady] = useState(false);
  const [zhihuReady, setZhihuReady] = useState(false);
  const [redditReady, setRedditReady] = useState(false);

  const saveSearchHistory = async (platform: string, keyword: string, items: any[]) => {
    const historyItems: SearchHistoryItem[] = (Array.isArray(items) ? items : []).map((item, index) => ({
      id: String(item.id || `${platform}-${keyword}-${index}`),
      platform,
      keyword,
      title: item.title || item.text || '无标题',
      content: item.content || item.abstract || item.text || '',
      url: item.link || item.url || '',
      timestamp: item.created_at || new Date().toISOString(),
    }));

    if (historyItems.length === 0) {
      return;
    }

    const now = new Date();
    const record: HistoryRecord = {
      id: `search-${now.getTime()}`,
      date: now.toISOString().split('T')[0],
      timestamp: now.toISOString(),
      type: 'search',
      itemCount: historyItems.length,
      data: historyItems,
    };

    const result = await browser.storage.local.get(['historyRecords']);
    const existing = Array.isArray(result.historyRecords) ? result.historyRecords as HistoryRecord[] : [];
    await browser.storage.local.set({ historyRecords: [record, ...existing].slice(0, 100) });
  };
  useEffect(() => {
    browser.storage.local
      .get(['searchKeywords', 'searchResults', 'weiboSearchResults', 'douyinSearchResults', 'xinhuaSearchResults', 'toutiaoSearchResults', 'tiebaSearchResults', 'zhihuSearchResults', 'redditSearchResults', 'searchLastUpdate', 'twitterTransactionId', 'twitterSearchEndpointId'])
      .then((r) => {
        if (r.searchKeywords) setKeywords(r.searchKeywords as KeywordMonitorConfig[]);
        if (r.searchResults) setTwitterResults(r.searchResults as Record<string, TweetResult[]>);
        if (r.weiboSearchResults) setWeiboResults(r.weiboSearchResults as Record<string, WeiboPostResult[]>);
        if (r.douyinSearchResults) setDouyinResults(r.douyinSearchResults as Record<string, DouyinPostResult[]>);
        if (r.xinhuaSearchResults) setXinhuaResults(r.xinhuaSearchResults as Record<string, XinhuaNewsResult[]>);
        if (r.toutiaoSearchResults) setToutiaoResults(r.toutiaoSearchResults as Record<string, ToutiaoNewsResult[]>);
        if (r.tiebaSearchResults) setTiebaResults(r.tiebaSearchResults as Record<string, TiebaPostResult[]>);
        if (r.zhihuSearchResults) setZhihuResults(r.zhihuSearchResults as Record<string, ZhihuSearchResult[]>);
        if (r.redditSearchResults) setRedditResults(r.redditSearchResults as Record<string, RedditSearchResult[]>);
        if (r.searchLastUpdate) setLastUpdate(r.searchLastUpdate as Record<string, string>);
        setHasCredential(!!(r.twitterTransactionId && r.twitterSearchEndpointId));
      });

    weiboSearchMonitor.checkLoginStatus().then(setWeiboLoggedIn);
    douyinSearchMonitor.checkReadyStatus().then(setDouyinReady);
    toutiaoSearchMonitor.checkReadyStatus().then(setToutiaoReady);
    tiebaSearchMonitor.checkReadyStatus().then(setTiebaReady);
    zhihuSearchMonitor.checkReadyStatus().then(setZhihuReady);
    redditSearchMonitor.checkReadyStatus().then(setRedditReady);

    const listener = (changes: Record<string, any>) => {
      if (changes.twitterTransactionId || changes.twitterSearchEndpointId) {
        browser.storage.local
          .get(['twitterTransactionId', 'twitterSearchEndpointId'])
          .then((r) => setHasCredential(!!(r.twitterTransactionId && r.twitterSearchEndpointId)));
      }
      if (changes.douyinSearchContext) {
        douyinSearchMonitor.checkReadyStatus().then(setDouyinReady);
      }
      if (changes.toutiaoSearchResults || changes.searchKeywords) {
        toutiaoSearchMonitor.checkReadyStatus().then(setToutiaoReady);
      }
      if (changes.tiebaSearchResults || changes.searchKeywords) {
        tiebaSearchMonitor.checkReadyStatus().then(setTiebaReady);
      }
      if (changes.zhihuSearchResults || changes.searchKeywords) {
        zhihuSearchMonitor.checkReadyStatus().then(setZhihuReady);
      }
      if (changes.redditSearchResults || changes.searchKeywords) {
        redditSearchMonitor.checkReadyStatus().then(setRedditReady);
      }
      if (changes.searchResults?.newValue) {
        setTwitterResults(changes.searchResults.newValue as Record<string, TweetResult[]>);
      }
      if (changes.weiboSearchResults?.newValue) {
        setWeiboResults(changes.weiboSearchResults.newValue as Record<string, WeiboPostResult[]>);
      }
      if (changes.douyinSearchResults?.newValue) {
        setDouyinResults(changes.douyinSearchResults.newValue as Record<string, DouyinPostResult[]>);
      }
      if (changes.xinhuaSearchResults?.newValue) {
        setXinhuaResults(changes.xinhuaSearchResults.newValue as Record<string, XinhuaNewsResult[]>);
      }
      if (changes.toutiaoSearchResults?.newValue) {
        setToutiaoResults(changes.toutiaoSearchResults.newValue as Record<string, ToutiaoNewsResult[]>);
      }
      if (changes.tiebaSearchResults?.newValue) {
        setTiebaResults(changes.tiebaSearchResults.newValue as Record<string, TiebaPostResult[]>);
      }
      if (changes.zhihuSearchResults?.newValue) {
        setZhihuResults(changes.zhihuSearchResults.newValue as Record<string, ZhihuSearchResult[]>);
      }
      if (changes.redditSearchResults?.newValue) {
        setRedditResults(changes.redditSearchResults.newValue as Record<string, RedditSearchResult[]>);
      }
      if (changes.searchLastUpdate?.newValue) {
        setLastUpdate(changes.searchLastUpdate.newValue as Record<string, string>);
      }
    };
    browser.storage.onChanged.addListener(listener);
    return () => browser.storage.onChanged.removeListener(listener);
  }, []);

  // 切换平台时，自动选中该平台第一个关键字
  useEffect(() => {
    const first = keywords.find(k => k.platform === activePlatform);
    setSelectedId(first?.id ?? null);
  }, [activePlatform, keywords]);

  const platformKeywords = keywords.filter(k => k.platform === activePlatform);

  const addKeyword = async () => {
    const kw = newKeyword.trim();
    if (!kw || keywords.some((k) => k.keyword === kw && k.platform === activePlatform)) return;
    const hadSelectedKeyword = selectedId !== null;
    const config: KeywordMonitorConfig = {
      id: `kw-${activePlatform}-${Date.now()}`,
      platform: activePlatform,
      keyword: kw,
      enabled: true,
      createdAt: new Date().toISOString(),
    };
    const updated = [...keywords, config];
    setKeywords(updated);
    setNewKeyword('');
    if (!hadSelectedKeyword) {
      setSelectedId(config.id);
    }
    await browser.storage.local.set({ searchKeywords: updated });
    if (activePlatform === 'twitter') {
      doTwitterSearch(config, twitterResults, lastUpdate);
    } else if (activePlatform === 'weibo') {
      doWeiboSearch(config, weiboResults, lastUpdate);
    } else if (activePlatform === 'douyin') {
      doDouyinSearch(config, douyinResults, lastUpdate);
    } else if (activePlatform === 'xinhua') {
      doXinhuaSearch(config, xinhuaResults, lastUpdate);
    } else if (activePlatform === 'toutiao') {
      doToutiaoSearch(config, toutiaoResults, lastUpdate);
    } else if (activePlatform === 'tieba') {
      doTiebaSearch(config, tiebaResults, lastUpdate);
    } else if (activePlatform === 'zhihu') {
      doZhihuSearch(config, zhihuResults, lastUpdate);
    } else {
      doRedditSearch(config, redditResults, lastUpdate);
    }
  };

  const removeKeyword = async (id: string) => {
    const updated = keywords.filter((k) => k.id !== id);
    setKeywords(updated);
    if (selectedId === id) {
      const next = updated.find(k => k.platform === activePlatform);
      setSelectedId(next?.id ?? null);
    }
    const newTwRes = { ...twitterResults };
    const newWbRes = { ...weiboResults };
    const newDyRes = { ...douyinResults };
    const newXhRes = { ...xinhuaResults };
    const newTtRes = { ...toutiaoResults };
    const newTbRes = { ...tiebaResults };
    const newZhRes = { ...zhihuResults };
    const newRdRes = { ...redditResults };
    const newErrors = { ...searchErrors };
    delete newTwRes[id];
    delete newWbRes[id];
    delete newDyRes[id];
    delete newXhRes[id];
    delete newTtRes[id];
    delete newTbRes[id];
    delete newZhRes[id];
    delete newRdRes[id];
    delete newErrors[id];
    setTwitterResults(newTwRes);
    setWeiboResults(newWbRes);
    setDouyinResults(newDyRes);
    setXinhuaResults(newXhRes);
    setToutiaoResults(newTtRes);
    setTiebaResults(newTbRes);
    setZhihuResults(newZhRes);
    setRedditResults(newRdRes);
    setSearchErrors(newErrors);
    await browser.storage.local.set({
      searchKeywords: updated,
      searchResults: newTwRes,
      weiboSearchResults: newWbRes,
      douyinSearchResults: newDyRes,
      xinhuaSearchResults: newXhRes,
      toutiaoSearchResults: newTtRes,
      tiebaSearchResults: newTbRes,
      zhihuSearchResults: newZhRes,
      redditSearchResults: newRdRes,
    });
  };

  const doTwitterSearch = async (
    config: KeywordMonitorConfig,
    curResults: Record<string, TweetResult[]>,
    curLastUpdate: Record<string, string>,
  ) => {
    setLoading((p) => ({ ...p, [config.id]: true }));
    setSearchErrors((p) => ({ ...p, [config.id]: '' }));
    try {
      const tweets = await twitterSearchMonitor.searchByKeyword(config.keyword);
      const stored = await browser.storage.local.get(['searchResults', 'searchLastUpdate']);
      const baseResults = { ...(stored.searchResults as Record<string, TweetResult[]> | undefined ?? curResults) };
      const baseLastUpdate = { ...(stored.searchLastUpdate as Record<string, string> | undefined ?? curLastUpdate) };
      const newRes = { ...baseResults, [config.id]: tweets };
      const newUpd = { ...baseLastUpdate, [config.id]: new Date().toISOString() };
      setTwitterResults(newRes);
      setLastUpdate(newUpd);
      setSearchErrors((p) => ({ ...p, [config.id]: '' }));
      await browser.storage.local.set({ searchResults: newRes, searchLastUpdate: newUpd });
      await saveSearchHistory(config.platform, config.keyword, tweets);
    } catch (e) {
      console.error('Twitter search failed:', e);
      setSearchErrors((p) => ({ ...p, [config.id]: '本次刷新失败，已保留上次结果。请间隔 5-10 秒后再试。' }));
    } finally {
      setLoading((p) => ({ ...p, [config.id]: false }));
    }
  };

  const doWeiboSearch = async (
    config: KeywordMonitorConfig,
    curResults: Record<string, WeiboPostResult[]>,
    curLastUpdate: Record<string, string>,
  ) => {
    setLoading((p) => ({ ...p, [config.id]: true }));
    setSearchErrors((p) => ({ ...p, [config.id]: '' }));
    try {
      const posts = await weiboSearchMonitor.searchByKeyword(config.keyword);
      const newRes = { ...curResults, [config.id]: posts };
      const newUpd = { ...curLastUpdate, [config.id]: new Date().toISOString() };
      setWeiboResults(newRes);
      setLastUpdate(newUpd);
      setSearchErrors((p) => ({ ...p, [config.id]: '' }));
      await browser.storage.local.set({ weiboSearchResults: newRes, searchLastUpdate: newUpd });
      await saveSearchHistory(config.platform, config.keyword, posts);
    } catch (e) {
      console.error('Weibo search failed:', e);
      setSearchErrors((p) => ({ ...p, [config.id]: '本次刷新失败，已保留上次结果。请间隔 5-10 秒后再试。' }));
    } finally {
      setLoading((p) => ({ ...p, [config.id]: false }));
    }
  };

  const doDouyinSearch = async (
    config: KeywordMonitorConfig,
    curResults: Record<string, DouyinPostResult[]>,
    curLastUpdate: Record<string, string>,
  ) => {
    setLoading((p) => ({ ...p, [config.id]: true }));
    setSearchErrors((p) => ({ ...p, [config.id]: '' }));
    try {
      const posts = await douyinSearchMonitor.searchByKeyword(config.keyword);
      const newRes = { ...curResults, [config.id]: posts };
      const newUpd = { ...curLastUpdate, [config.id]: new Date().toISOString() };
      setDouyinResults(newRes);
      setLastUpdate(newUpd);
      setSearchErrors((p) => ({ ...p, [config.id]: '' }));
      await browser.storage.local.set({ douyinSearchResults: newRes, searchLastUpdate: newUpd });
      await saveSearchHistory(config.platform, config.keyword, posts);
    } catch (e) {
      console.error('Douyin search failed:', e);
      setSearchErrors((p) => ({ ...p, [config.id]: '本次刷新失败，已保留上次结果。请间隔 5-10 秒后再试。' }));
    } finally {
      setLoading((p) => ({ ...p, [config.id]: false }));
    }
  };

  const doXinhuaSearch = async (
    config: KeywordMonitorConfig,
    curResults: Record<string, XinhuaNewsResult[]>,
    curLastUpdate: Record<string, string>,
  ) => {
    setLoading((p) => ({ ...p, [config.id]: true }));
    setSearchErrors((p) => ({ ...p, [config.id]: '' }));
    try {
      const newsList = await xinhuaSearchMonitor.searchByKeyword(config.keyword);
      const newRes = { ...curResults, [config.id]: newsList };
      const newUpd = { ...curLastUpdate, [config.id]: new Date().toISOString() };
      setXinhuaResults(newRes);
      setLastUpdate(newUpd);
      setSearchErrors((p) => ({ ...p, [config.id]: '' }));
      await browser.storage.local.set({ xinhuaSearchResults: newRes, searchLastUpdate: newUpd });
      await saveSearchHistory(config.platform, config.keyword, newsList);
    } catch (e) {
      console.error('Xinhua search failed:', e);
      setSearchErrors((p) => ({ ...p, [config.id]: '本次刷新失败，已保留上次结果。请间隔 5-10 秒后再试。' }));
    } finally {
      setLoading((p) => ({ ...p, [config.id]: false }));
    }
  };

  const doToutiaoSearch = async (
    config: KeywordMonitorConfig,
    curResults: Record<string, ToutiaoNewsResult[]>,
    curLastUpdate: Record<string, string>,
  ) => {
    setLoading((p) => ({ ...p, [config.id]: true }));
    setSearchErrors((p) => ({ ...p, [config.id]: '' }));
    try {
      const newsList = await toutiaoSearchMonitor.searchByKeyword(config.keyword);
      const newRes = { ...curResults, [config.id]: newsList };
      const newUpd = { ...curLastUpdate, [config.id]: new Date().toISOString() };
      setToutiaoResults(newRes);
      setLastUpdate(newUpd);
      setSearchErrors((p) => ({ ...p, [config.id]: '' }));
      await browser.storage.local.set({ toutiaoSearchResults: newRes, searchLastUpdate: newUpd });
      await saveSearchHistory(config.platform, config.keyword, newsList);
    } catch (e) {
      console.error('Toutiao search failed:', e);
      setSearchErrors((p) => ({ ...p, [config.id]: '本次刷新失败，已保留上次结果。请间隔 5-10 秒后再试。' }));
    } finally {
      setLoading((p) => ({ ...p, [config.id]: false }));
    }
  };

  const doTiebaSearch = async (
    config: KeywordMonitorConfig,
    curResults: Record<string, TiebaPostResult[]>,
    curLastUpdate: Record<string, string>,
  ) => {
    setLoading((p) => ({ ...p, [config.id]: true }));
    setSearchErrors((p) => ({ ...p, [config.id]: '' }));
    try {
      const posts = await tiebaSearchMonitor.searchByKeyword(config.keyword);
      const newRes = { ...curResults, [config.id]: posts };
      const newUpd = { ...curLastUpdate, [config.id]: new Date().toISOString() };
      setTiebaResults(newRes);
      setLastUpdate(newUpd);
      setSearchErrors((p) => ({ ...p, [config.id]: '' }));
      await browser.storage.local.set({ tiebaSearchResults: newRes, searchLastUpdate: newUpd });
      await saveSearchHistory(config.platform, config.keyword, posts);
    } catch (e) {
      console.error('Tieba search failed:', e);
      setSearchErrors((p) => ({ ...p, [config.id]: '本次刷新失败，已保留上次结果。请间隔 5-10 秒后再试。' }));
    } finally {
      setLoading((p) => ({ ...p, [config.id]: false }));
    }
  };

  const doZhihuSearch = async (
    config: KeywordMonitorConfig,
    curResults: Record<string, ZhihuSearchResult[]>,
    curLastUpdate: Record<string, string>,
  ) => {
    setLoading((p) => ({ ...p, [config.id]: true }));
    setSearchErrors((p) => ({ ...p, [config.id]: '' }));
    try {
      const items = await zhihuSearchMonitor.searchByKeyword(config.keyword);
      const newRes = { ...curResults, [config.id]: items };
      const newUpd = { ...curLastUpdate, [config.id]: new Date().toISOString() };
      setZhihuResults(newRes);
      setLastUpdate(newUpd);
      setSearchErrors((p) => ({ ...p, [config.id]: '' }));
      await browser.storage.local.set({ zhihuSearchResults: newRes, searchLastUpdate: newUpd });
      await saveSearchHistory(config.platform, config.keyword, items);
    } catch (e) {
      console.error('Zhihu search failed:', e);
      setSearchErrors((p) => ({ ...p, [config.id]: '本次刷新失败，已保留上次结果。请间隔 5-10 秒后再试。' }));
    } finally {
      setLoading((p) => ({ ...p, [config.id]: false }));
    }
  };

  const doRedditSearch = async (
    config: KeywordMonitorConfig,
    curResults: Record<string, RedditSearchResult[]>,
    curLastUpdate: Record<string, string>,
  ) => {
    setLoading((p) => ({ ...p, [config.id]: true }));
    setSearchErrors((p) => ({ ...p, [config.id]: '' }));
    try {
      const items = await redditSearchMonitor.searchByKeyword(config.keyword);
      const newRes = { ...curResults, [config.id]: items };
      const newUpd = { ...curLastUpdate, [config.id]: new Date().toISOString() };
      setRedditResults(newRes);
      setLastUpdate(newUpd);
      setSearchErrors((p) => ({ ...p, [config.id]: '' }));
      await browser.storage.local.set({ redditSearchResults: newRes, searchLastUpdate: newUpd });
      await saveSearchHistory(config.platform, config.keyword, items);
    } catch (e) {
      console.error('Reddit search failed:', e);
      setSearchErrors((p) => ({ ...p, [config.id]: '本次刷新失败，已保留上次结果。请间隔 5-10 秒后再试。' }));
    } finally {
      setLoading((p) => ({ ...p, [config.id]: false }));
    }
  };

  const doSearch = (config: KeywordMonitorConfig) => {
    if (config.platform === 'twitter') {
      doTwitterSearch(config, twitterResults, lastUpdate);
    } else if (config.platform === 'weibo') {
      doWeiboSearch(config, weiboResults, lastUpdate);
    } else if (config.platform === 'douyin') {
      doDouyinSearch(config, douyinResults, lastUpdate);
    } else if (config.platform === 'xinhua') {
      doXinhuaSearch(config, xinhuaResults, lastUpdate);
    } else if (config.platform === 'toutiao') {
      doToutiaoSearch(config, toutiaoResults, lastUpdate);
    } else if (config.platform === 'tieba') {
      doTiebaSearch(config, tiebaResults, lastUpdate);
    } else if (config.platform === 'zhihu') {
      doZhihuSearch(config, zhihuResults, lastUpdate);
    } else {
      doRedditSearch(config, redditResults, lastUpdate);
    }
  };

  const selected = keywords.find((k) => k.id === selectedId);
  const selResults = selectedId
    ? (activePlatform === 'twitter'
      ? twitterResults[selectedId]
      : activePlatform === 'weibo'
        ? weiboResults[selectedId]
        : activePlatform === 'douyin'
          ? douyinResults[selectedId]
          : activePlatform === 'xinhua'
            ? xinhuaResults[selectedId]
            : activePlatform === 'toutiao'
              ? toutiaoResults[selectedId]
              : activePlatform === 'tieba'
                ? tiebaResults[selectedId]
                : activePlatform === 'zhihu'
                  ? zhihuResults[selectedId]
                  : redditResults[selectedId]) ?? []
    : [];
  const isLoading = selectedId ? (loading[selectedId] ?? false) : false;

  return (
    <div className="space-y-3">
      <Card radius="lg" className="border-none bg-emerald-50 dark:bg-emerald-950">
        <CardBody className="p-2 text-[12px] text-emerald-700 dark:text-emerald-300">
          这是针对已有平台进行关键字检索，便于实时浏览与监测舆情信息。
        </CardBody>
      </Card>

      {/* 平台切换 */}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={activePlatform === 'twitter' ? 'solid' : 'flat'}
          color={activePlatform === 'twitter' ? 'primary' : 'default'}
          onPress={() => setActivePlatform('twitter')}
          className="flex-1 min-w-0 px-2 text-[13px]"
        >
          <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
            <img src="/platforms/x.png" alt="X" className="w-4 h-4 rounded-sm object-cover" />
            <span className="truncate">Twitter</span>
          </span>
        </Button>
        <Button
          size="sm"
          variant={activePlatform === 'weibo' ? 'solid' : 'flat'}
          color={activePlatform === 'weibo' ? 'primary' : 'default'}
          onPress={() => setActivePlatform('weibo')}
          className="flex-1 min-w-0 px-2 text-[13px]"
        >
          <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
            <img src="/platforms/weibo.png" alt="微博" className="w-4 h-4 rounded-sm object-cover" />
            <span className="truncate">微博</span>
          </span>
        </Button>
        <Button
          size="sm"
          variant={activePlatform === 'douyin' ? 'solid' : 'flat'}
          color={activePlatform === 'douyin' ? 'primary' : 'default'}
          onPress={() => setActivePlatform('douyin')}
          className="flex-1 min-w-0 px-2 text-[13px]"
        >
          <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
            <img src="/platforms/douyin.png" alt="抖音" className="w-4 h-4 rounded-sm object-cover" />
            <span className="truncate">抖音</span>
          </span>
        </Button>
        <Button
          size="sm"
          variant={activePlatform === 'xinhua' ? 'solid' : 'flat'}
          color={activePlatform === 'xinhua' ? 'primary' : 'default'}
          onPress={() => setActivePlatform('xinhua')}
          className="flex-1 min-w-0 px-2 text-[13px]"
        >
          <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
            <img src="/platforms/renminwang.png" alt="新华网" className="w-4 h-4 rounded-sm object-cover" />
            <span className="truncate">新华网</span>
          </span>
        </Button>
        <Button
          size="sm"
          variant={activePlatform === 'toutiao' ? 'solid' : 'flat'}
          color={activePlatform === 'toutiao' ? 'primary' : 'default'}
          onPress={() => setActivePlatform('toutiao')}
          className="flex-1 min-w-0 px-2 text-[13px]"
        >
          <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
            <img src="/platforms/toutiao.png" alt="头条" className="w-4 h-4 rounded-sm object-cover" />
            <span className="truncate">头条</span>
          </span>
        </Button>
        <Button
          size="sm"
          variant={activePlatform === 'tieba' ? 'solid' : 'flat'}
          color={activePlatform === 'tieba' ? 'primary' : 'default'}
          onPress={() => setActivePlatform('tieba')}
          className="flex-1 min-w-0 px-2 text-[13px]"
        >
          <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
            <img src="/platforms/baidu.png" alt="贴吧" className="w-4 h-4 rounded-sm object-cover" />
            <span className="truncate">贴吧</span>
          </span>
        </Button>
        <Button
          size="sm"
          variant={activePlatform === 'zhihu' ? 'solid' : 'flat'}
          color={activePlatform === 'zhihu' ? 'primary' : 'default'}
          onPress={() => setActivePlatform('zhihu')}
          className="flex-1 min-w-0 px-2 text-[13px]"
        >
          <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
            <img src="/platforms/zhihu.png" alt="知乎" className="w-4 h-4 rounded-sm object-cover" />
            <span className="truncate">知乎</span>
          </span>
        </Button>
        <Button
          size="sm"
          variant={activePlatform === 'reddit' ? 'solid' : 'flat'}
          color={activePlatform === 'reddit' ? 'primary' : 'default'}
          onPress={() => setActivePlatform('reddit')}
          className="flex-1 min-w-0 px-2 text-[13px]"
        >
          <span className="inline-flex w-full items-center justify-center gap-1.5 min-w-0">
            <img src="/platforms/reddit.png" alt="Reddit" className="w-4 h-4 rounded-sm object-cover" />
            <span className="truncate">Reddit</span>
          </span>
        </Button>
      </div>

      {/* 关键字输入 */}
      <div className="flex gap-2 items-center">
        <Input
          size="sm"
          placeholder="输入关键字..."
          value={newKeyword}
          onValueChange={setNewKeyword}
          onKeyDown={(e) => e.key === 'Enter' && addKeyword()}
          className="flex-1"
        />
        <Button size="sm" color="primary" onPress={addKeyword} isDisabled={!newKeyword.trim()}>
          添加
        </Button>
      </div>

      {/* 状态提示 */}
      {activePlatform === 'twitter' && !hasCredential && (
        <Card radius="lg" className="border-none bg-amber-50 dark:bg-amber-950">
          <CardBody className="p-2 text-[11px] text-amber-700 dark:text-amber-300">
            ⚠️ 请先在浏览器中打开 推特(x.com) 并搜索任意内容，扩展将自动监听状态
          </CardBody>
        </Card>
      )}
      {activePlatform === 'weibo' && !weiboLoggedIn && (
        <Card radius="lg" className="border-none bg-amber-50 dark:bg-amber-950">
          <CardBody className="p-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-amber-700 dark:text-amber-300">⚠️ 未检测到微博登录状态，请登录微博(weibo.com)后刷新</span>
              <div className="flex gap-1">
                <Button size="sm" color="primary" variant="flat" className="text-[12px] h-6"
                  onPress={() => window.open('https://weibo.com/login.php', '_blank')}>
                  去登录
                </Button>
                <Button size="sm" color="success" variant="flat" className="text-[12px] h-6"
                  onPress={() => weiboSearchMonitor.checkLoginStatus().then(setWeiboLoggedIn)}>
                  刷新
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
      )}
      {activePlatform === 'douyin' && !douyinReady && (
        <Card radius="lg" className="border-none bg-amber-50 dark:bg-amber-950">
          <CardBody className="p-2">
            <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-amber-700 dark:text-amber-300">
                ⚠️ 请先在抖音(douyin.com) 登录并手动搜索一次，会自动捕获搜索上下文后再进行后台监控
              </span>
              <Button
                size="sm"
                color="success"
                variant="flat"
                className="text-[12px] h-6"
                onPress={() => douyinSearchMonitor.checkReadyStatus().then(setDouyinReady)}
              >
                刷新
              </Button>
            </div>
          </CardBody>
        </Card>
      )}
      {activePlatform === 'douyin' && douyinReady && (
        <Card radius="lg" className="border-none bg-emerald-50 dark:bg-emerald-950">
          <CardBody className="p-2 text-[12px] text-emerald-700 dark:text-emerald-300">
            ✅ 抖音已就绪，新增关键字后会由后台定时刷新并写回列表
          </CardBody>
        </Card>
      )}
      {activePlatform === 'xinhua' && (
        <Card radius="lg" className="border-none bg-sky-50 dark:bg-sky-950">
          <CardBody className="p-2 text-[12px] text-sky-700 dark:text-sky-300">
            ℹ️ 新华网关键字监控直接请求搜索接口，无需登录
          </CardBody>
        </Card>
      )}
      {activePlatform === 'toutiao' && (
        <Card radius="lg" className="border-none bg-orange-50 dark:bg-orange-950">
          <CardBody className="p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-orange-700 dark:text-orange-300">
                {toutiaoReady
                  ? '✅ 今日头条已就绪，会抓取搜索结果并自动解析卡片数据'
                  : '⚠️ 未检测到头条(toutiao.com)登录状态，请登录或使用过头条系站点后再刷新即可'}
              </span>
              <Button
                size="sm"
                color={toutiaoReady ? 'success' : 'primary'}
                variant="flat"
                className="text-[12px] h-6"
                onPress={() => toutiaoSearchMonitor.checkReadyStatus().then(setToutiaoReady)}
              >
                刷新
              </Button>
            </div>
          </CardBody>
        </Card>
      )}
      {activePlatform === 'tieba' && (
        <Card radius="lg" className="border-none bg-blue-50 dark:bg-blue-950">
          <CardBody className="p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-blue-700 dark:text-blue-300">
                {tiebaReady
                  ? '✅ 百度贴吧已就绪，会返回帖子标题、作者、吧名与媒体资源'
                  : '⚠️ 未读取到当前浏览器中的 baidu.com / tieba.baidu.com 相关 Cookie，请登录百度系站点后再刷新'}
              </span>
              <Button
                size="sm"
                color={tiebaReady ? 'success' : 'primary'}
                variant="flat"
                className="text-[12px] h-6"
                onPress={() => tiebaSearchMonitor.checkReadyStatus().then(setTiebaReady)}
              >
                刷新
              </Button>
            </div>
          </CardBody>
        </Card>
      )}
      {activePlatform === 'zhihu' && (
        <Card radius="lg" className="border-none bg-cyan-50 dark:bg-cyan-950">
          <CardBody className="p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-cyan-700 dark:text-cyan-300">
                {zhihuReady
                  ? '✅ 知乎已就绪，会返回标题、作者、摘要与互动数据'
                  : '⚠️ 未检测到当前浏览器中的知乎(zhihu.com) 登录状态，请登录知乎后再刷新'}
              </span>
              <Button
                size="sm"
                color={zhihuReady ? 'success' : 'primary'}
                variant="flat"
                className="text-[12px] h-6"
                onPress={() => zhihuSearchMonitor.checkReadyStatus().then(setZhihuReady)}
              >
                刷新
              </Button>
            </div>
          </CardBody>
        </Card>
      )}
      {activePlatform === 'reddit' && (
        <Card radius="lg" className="border-none bg-orange-50 dark:bg-orange-950">
          <CardBody className="p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-orange-700 dark:text-orange-300">
                {redditReady
                  ? '✅ Reddit 已就绪，会抓取最新搜索结果并显示社区、作者与互动数据'
                  : '⚠️ 未检测到当前浏览器中的reddit登录状态，请登录 Reddit 后再刷新'}
              </span>
              <Button
                size="sm"
                color={redditReady ? 'success' : 'primary'}
                variant="flat"
                className="text-[12px] h-6"
                onPress={() => redditSearchMonitor.checkReadyStatus().then(setRedditReady)}
              >
                刷新
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* 关键字列表 */}
      {platformKeywords.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {platformKeywords.map((kw) => (
            <Chip
              key={kw.id}
              variant={selectedId === kw.id ? 'solid' : 'flat'}
              color={selectedId === kw.id ? 'primary' : 'default'}
              size="sm"
              onClose={() => removeKeyword(kw.id)}
              onClick={() => setSelectedId(kw.id)}
              className="cursor-pointer"
            >
              {kw.keyword}
            </Chip>
          ))}
        </div>
      )}

      {selectedId && searchErrors[selectedId] && (
        <Card radius="lg" className="border-none bg-amber-50 dark:bg-amber-950">
          <CardBody className="p-2 text-[12px] text-amber-700 dark:text-amber-300">
            ⚠️ {searchErrors[selectedId]}
          </CardBody>
        </Card>
      )}

      {/* 结果头部 */}
      {selected && (
        <div className="flex items-center justify-between text-[12px] text-gray-500 px-1">
          <span>"{selected.keyword}" 的搜索结果</span>
          <div className="flex items-center gap-2">
            {lastUpdate[selected.id] && (
              <span>{new Date(lastUpdate[selected.id]).toLocaleTimeString()}</span>
            )}
            {searchErrors[selected.id] && (
              <span className="text-amber-500">刷新失败</span>
            )}
            <Button
              size="sm" variant="flat" isIconOnly isLoading={isLoading}
              onPress={() => doSearch(selected)}
              className="h-6 w-6 min-w-6 text-[13px]"
            >
              🔄
            </Button>
          </div>
        </div>
      )}

      {/* 结果内容 */}
      {isLoading && selResults.length === 0 ? (
        <div className="flex justify-center py-8"><Spinner size="md" /></div>
      ) : selResults.length > 0 ? (
        <div className="space-y-2">
          {activePlatform === 'twitter' && (selResults as TweetResult[]).map((t) => <TweetCard key={t.id} tweet={t} />)}
          {activePlatform === 'weibo' && (selResults as WeiboPostResult[]).map((p) => <WeiboPostCard key={p.id} post={p} />)}
          {activePlatform === 'douyin' && (selResults as DouyinPostResult[]).map((p) => <DouyinPostCard key={p.id} post={p} />)}
          {activePlatform === 'xinhua' && (selResults as XinhuaNewsResult[]).map((item) => <XinhuaNewsCard key={item.id} news={item} />)}
          {activePlatform === 'toutiao' && (selResults as ToutiaoNewsResult[]).map((item) => <ToutiaoNewsCard key={item.id} news={item} />)}
          {activePlatform === 'tieba' && (selResults as TiebaPostResult[]).map((item) => <TiebaPostCard key={item.id} post={item} />)}
          {activePlatform === 'zhihu' && (selResults as ZhihuSearchResult[]).map((item) => <ZhihuResultCard key={item.id} item={item} />)}
          {activePlatform === 'reddit' && (selResults as RedditSearchResult[]).map((item) => <RedditResultCard key={item.id} item={item} />)}
        </div>
      ) : selected ? (
        <Card shadow="none" className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800">
          <CardBody className="p-8 text-center text-gray-400 text-[14px]">
            <div className="text-4xl mb-2">🔍</div>
            <div>点击 🔄 开始搜索</div>
          </CardBody>
        </Card>
      ) : (
        <Card shadow="none" className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-gray-800">
          <CardBody className="p-8 text-center text-gray-400 text-[14px]">
            <div className="text-4xl mb-2">📡</div>
            <div>添加关键字开始监控</div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
