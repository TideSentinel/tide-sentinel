import { defineConfig } from "wxt";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "潮汐 (Tide)",
    description: "舆情如潮，顺势而上。实时收集国内外热点新闻，监控社交媒体动态，全网关键字精准检索。",
    short_name: "潮汐",
    icons: {
      16: "/icon/16.png",
      32: "/icon/32.png",
      48: "/icon/48.png",
      64: "/icon/64.png",
      128: "/icon/128.png",
      256: "/icon/256.png",
    },
    permissions: [
      "storage",
      "notifications",
      "cookies",
      "alarms",
      "sidePanel",
      "webRequest",
      "downloads",
      "declarativeNetRequest",
      "declarativeNetRequestWithHostAccess"
    ],
    host_permissions: [
      process.env.NODE_ENV === "development"
        ? "http://localhost:8080/*"
        : "https://api.tide-sentinel.online/*",
      "*://*.twitter.com/*",
      "*://*.x.com/*",
      "*://*.youtube.com/*",
      "*://*.douyin.com/*",
      "*://*.weibo.com/*",
      "*://*.weibo.cn/*",
      "*://*.sinaimg.cn/*",
      "*://*.news.cn/*",
      "*://*.toutiao.com/*",
      "*://*.baidu.com/*",
      "*://*.zhihu.com/*",
      "*://*.reddit.com/*",
    ],
    side_panel: {
      default_path: "sidepanel.html",
    },
  },
  runner: {
    disabled: true, // 禁用自动启动浏览器
  },
  vite: () => ({
    esbuild: {
      drop: ["console", "debugger"],
    },
    css: {
      postcss: "./postcss.config.js",
    },
  }),
});
