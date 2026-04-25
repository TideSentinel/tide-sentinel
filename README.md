# 潮汐 (Tide Sentinel)

> 舆情如潮，顺势而上。实时收集国内外热点新闻，监控社交媒体动态，全网关键字精准检索。

浏览器侧边栏扩展，聚合多平台热点、监控指定账号动态、支持跨平台关键字检索，并在发现新内容时推送桌面通知。

## 支持平台

| 功能 | 平台 |
|------|------|
| 热点聚合 | 微博、知乎、抖音、头条、贴吧、新华网、百度、豆瓣、虎扑、凤凰、澎湃、快手、人民网、Reddit、Twitter/X、YouTube |
| 账号监控 | Twitter/X、微博、知乎、Reddit、YouTube |
| 关键字检索 | Twitter/X、微博、抖音、新华网、头条、贴吧、知乎、Reddit |

## 功能特性

- **热点聚合** — 一键获取各平台实时热榜，支持按平台筛选，带热度值排名
- **账号监控** — 添加关注账号，后台定时拉取最新动态，新内容推送桌面通知
- **关键字检索** — 配置监控关键字，定时在多平台搜索并推送命中结果
- **收藏 & 历史** — 收藏感兴趣的条目，自动保存每次刷新的历史快照
- **媒体下载** — 支持查看并下载帖子中的图片和视频

## 技术栈

- [WXT](https://wxt.dev/) — 浏览器扩展构建框架（MV3）
- React 19 + TypeScript
- [HeroUI](https://www.heroui.com/) + Tailwind CSS v3
- pnpm

## 环境要求

- Node.js 18+
- pnpm 8+
- Chrome 114+ 或 Edge 114+（需支持 Side Panel API）

## 开发

```bash
# 安装依赖
pnpm install

# 启动开发服务器（Chrome）
pnpm dev

# 启动开发服务器（Firefox）
pnpm dev:firefox
```

WXT 不会自动打开浏览器（`runner.disabled = true`）。需手动在浏览器扩展管理页加载 `.output/chrome-mv3/` 目录。

## 构建

```bash
# 生产构建（Chrome）
pnpm build

# 生产构建（Firefox）
pnpm build:firefox

# 打包为可发布的 zip
pnpm zip
pnpm zip:firefox

# 仅做类型检查
pnpm compile
```

生产构建会自动移除所有 `console.*` 调用和 `debugger` 语句。

## 加载扩展

1. 打开 `chrome://extensions`
2. 开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」，选择 `.output/chrome-mv3/` 目录
4. 点击浏览器工具栏中的扩展图标，侧边栏会自动打开

## 架构概览

```
entrypoints/
├── background.ts          # Service Worker：侧边栏开关、请求头注入（Referer/Cookie）
├── background/
│   └── monitor.ts         # 后台定时任务：账号监控 & 关键字检索 alarm
├── content.ts             # Content Script（占位）
└── sidepanel/             # 主界面（React）
    ├── App.tsx            # 根组件，标签页路由，顶层状态
    ├── api/               # HotAPI：热点数据接口封装
    ├── components/        # UI 组件
    ├── monitors/          # 各平台账号监控器 & 搜索监控器
    ├── types/             # TypeScript 类型定义
    └── utils/             # 工具函数
```

### 请求头注入机制

部分平台（微博、抖音、新华网等）会校验 `Referer` / `Cookie`，而浏览器的 `fetch()` 禁止手动设置这些头。扩展通过 `declarativeNetRequest` 动态规则注入：

- **Referer / Origin**：启动时静态注册
- **Cookie**：从用户浏览器的对应域 Cookie 中动态读取，随 `cookies.onChanged` 事件实时同步

### Twitter 凭证捕获

Twitter 搜索 API 需要 `x-client-transaction-id`，该值随每次请求轮换。扩展通过 `webRequest.onSendHeaders` 被动监听用户访问 x.com 时的真实请求，自动提取并存入 `storage.local`，检索时复用。

**使用 Twitter / 抖音搜索前，需先在浏览器中访问一次对应网站并执行搜索，以便扩展捕获必要凭证。**

## 存储键说明

| Key | 用途 |
|-----|------|
| `monitoredAccounts` | 监控账号列表 |
| `cachedAccountPosts` | 账号动态缓存（后台写入） |
| `cachedHotItems` / `lastHotUpdateTime` | 热点数据缓存 |
| `historyRecords` | 历史快照（最多 100 条，上限 100 MB） |
| `searchKeywords` | 关键字监控配置 |
| `twitterTransactionId` / `twitterSearchEndpointId` | 捕获的 Twitter API 凭证 |
| `douyinSearchContext` | 捕获的抖音搜索上下文 |

## 隐私说明

扩展不收集或上传任何用户数据。所有数据仅存储在本地 `browser.storage.local` 中。Cookie 读取仅用于向对应平台发起请求，不会发送至第三方服务器。
