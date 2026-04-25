export interface TweetResult {
  id: string;
  text: string;
  created_at: string;
  author: {
    name: string;
    handle: string;
    avatar: string;
  };
  stats: {
    likes: number;
    retweets: number;
    replies: number;
    views: string;
  };
  media: Array<{ type: 'photo' | 'video'; url: string }>;
  link: string;
}

export interface WeiboPostResult {
  id: string;
  text: string;
  created_at: string;
  author: {
    name: string;
    uid: string;
    avatar: string;
  };
  stats: {
    likes: number;
    comments: number;
    reposts: number;
  };
  images: string[];
  link: string;
}

export interface DouyinPostResult {
  id: string;
  text: string;
  created_at: string;
  author: {
    name: string;
    avatar: string;
  };
  music: {
    title: string;
    author: string;
    url: string;
  };
  stats: {
    likes: number;
    comments: number;
    shares: number;
  };
  mediaType: 'video' | 'image';
  mediaUrls: string[];
  cover: string;
  link: string;
}

export interface XinhuaNewsResult {
  id: string;
  title: string;
  created_at: string;
  publishedAt: string;
  description: string;
  image: string;
  link: string;
}

export interface ToutiaoNewsResult {
  id: string;
  title: string;
  source: string;
  abstract: string;
  created_at: string;
  images: string[];
  hasVideo: boolean;
  link: string;
}

export interface TiebaPostResult {
  id: string;
  title: string;
  content: string;
  created_at: string;
  replyCount: number;
  likeCount: number;
  link: string;
  user: {
    loginName: string;
    nickname: string;
    avatar: string;
  };
  forum: {
    name: string;
    avatar: string;
    members: number;
    totalPosts: number;
  };
  media: {
    images: string[];
    videos: Array<{
      cover: string;
      url: string;
      width: number;
      height: number;
    }>;
  };
}

export interface ZhihuSearchResult {
  id: string;
  title: string;
  content: string;
  created_at: string;
  link: string;
  votes: number;
  comments: number;
  hasVideo: boolean;
  images: string[];
  author: {
    name: string;
    avatar: string;
  };
}

export interface RedditSearchResult {
  id: string;
  title: string;
  author: string;
  subreddit: string;
  created_at: string;
  post_url: string;
  score: number;
  comment_count: number;
  flair: string;
  type: 'video' | 'image' | 'text' | 'link/external';
  media_url: string;
  content_preview: string;
}

export interface KeywordMonitorConfig {
  id: string;
  platform: 'twitter' | 'weibo' | 'douyin' | 'xinhua' | 'toutiao' | 'tieba' | 'zhihu' | 'reddit';
  keyword: string;
  enabled: boolean;
  createdAt: string;
}
