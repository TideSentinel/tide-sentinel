interface PlatformFilterProps {
  platforms: string[];
  selectedPlatform: string;
  onPlatformChange: (platform: string) => void;
}

const PLATFORM_NAMES: Record<string, string> = {
  all: '全部', weibo: '微博', zhihu: '知乎', douyin: '抖音', baidu: '百度',
  douban: '豆瓣', hupu: '虎扑', ifeng: '凤凰', kuaishou: '快手',
  thepaper: '澎湃', tieba: '贴吧', toutiao: '头条', bilibili: 'B站',
  github: 'GitHub', ithome: 'IT之家', v2ex: 'V2EX', sspai: '少数派',
};

const PLATFORM_EMOJIS: Record<string, string> = {
  all: '⚡', weibo: '🔴', zhihu: '🔵', douyin: '🎵', baidu: '🔍',
  douban: '🎬', hupu: '🏀', ifeng: '📰', kuaishou: '⚡', thepaper: '📄',
  tieba: '💬', toutiao: '📢', bilibili: '📺', github: '🐙',
  ithome: '💻', v2ex: '🛠️', sspai: '⚡',
};

const PLATFORM_IMAGES: Record<string, string> = {
  weibo: '/platforms/weibo.png',
  zhihu: '/platforms/zhihu.png',
  douyin: '/platforms/douyin.png',
  baidu: '/platforms/baidu.png',
  tieba: '/platforms/baidu.png',
  douban: '/platforms/douban.png',
  hupu: '/platforms/hupu.png',
  ifeng: '/platforms/ifeng.png',
  kuaishou: '/platforms/kuaishou.png',
  thepaper: '/platforms/pengpai.png',
  pengpai: '/platforms/pengpai.png',
  toutiao: '/platforms/toutiao.png',
  reddit: '/platforms/reddit.png',
  youtube: '/platforms/youtube.png',
  twitter: '/platforms/x.png',
  x: '/platforms/x.png',
  renminwang: '/platforms/renminwang.png',
};

export default function PlatformFilter({ platforms, selectedPlatform, onPlatformChange }: PlatformFilterProps) {
  const allPlatforms = ['all', ...platforms];

  return (
    <div className="flex gap-1.5 flex-wrap">
      {allPlatforms.map((platform) => {
        const active = selectedPlatform === platform;
        return (
          <button
            key={platform}
            onClick={() => onPlatformChange(platform)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium
              transition-all duration-150 whitespace-nowrap
              ${active
                ? 'bg-primary text-white shadow-sm shadow-primary/30'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
          >
            {PLATFORM_IMAGES[platform] ? (
              <img src={PLATFORM_IMAGES[platform]} alt={PLATFORM_NAMES[platform] || platform} className="w-3.5 h-3.5 rounded-sm object-cover flex-shrink-0" />
            ) : (
              <span>{PLATFORM_EMOJIS[platform] || '📱'}</span>
            )}
            <span>{PLATFORM_NAMES[platform] || platform}</span>
          </button>
        );
      })}
    </div>
  );
}
