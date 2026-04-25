import './background/monitor';

const WEIBO_REFERER_RULE_ID = 100;
const DOUYIN_REFERER_RULE_ID = 101;
const XINHUA_REFERER_RULE_ID = 102;
const TOUTIAO_REFERER_RULE_ID = 103;
const TOUTIAO_COOKIE_RULE_ID = 104;
const TIEBA_REFERER_RULE_ID = 105;
const TIEBA_COOKIE_RULE_ID = 106;
const ZHIHU_REFERER_RULE_ID = 107;
const ZHIHU_COOKIE_RULE_ID = 108;
const REDDIT_REFERER_RULE_ID = 109;
const REDDIT_COOKIE_RULE_ID = 110;
const XINHUA_COOKIE_RULE_ID = 111;

export default defineBackground(() => {
  console.log('Hello background!', { id: browser.runtime.id });
  console.log('后台监控服务已启动');

  browser.sidePanel.setPanelBehavior({
    openPanelOnActionClick: true,
  }).catch((error) => {
    console.error('设置侧边栏点击行为失败:', error);
  });

  // 注入 Referer 头，绕过微博反爬虫检测
  // Referer 是禁止头，fetch() 无法手动设置，必须通过 declarativeNetRequest 注入
  browser.declarativeNetRequest.updateDynamicRules({
  removeRuleIds: [WEIBO_REFERER_RULE_ID, DOUYIN_REFERER_RULE_ID, XINHUA_REFERER_RULE_ID, TOUTIAO_REFERER_RULE_ID, TIEBA_REFERER_RULE_ID, ZHIHU_REFERER_RULE_ID, REDDIT_REFERER_RULE_ID],
  addRules: [
    {
      id: WEIBO_REFERER_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          // 建议同时设置 Referer 和 Origin
          { header: 'Referer', operation: 'set', value: 'https://weibo.com/' },
          { header: 'Origin', operation: 'set', value: 'https://weibo.com' },
        ],
      },
      condition: {
        // 使用 regexFilter 比 urlFilter 更精确且稳定
        regexFilter: '^https?://[^/]*weibo\\.com/ajax/.*', 
        // 包含 xmlhttprequest
        resourceTypes: ['xmlhttprequest'],
      },
    },
    {
      id: DOUYIN_REFERER_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          { header: 'Referer', operation: 'set', value: 'https://www.douyin.com/' },
          { header: 'Origin', operation: 'set', value: 'https://www.douyin.com' },
        ],
      },
      condition: {
        regexFilter: '^https?://www\.douyin\.com/aweme/v1/web/general/search/single/.*',
        resourceTypes: ['xmlhttprequest'],
      },
    },
    {
      id: XINHUA_REFERER_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          { header: 'Referer', operation: 'set', value: 'https://so.news.cn/' },
          { header: 'Origin', operation: 'set', value: 'https://so.news.cn' },
        ],
      },
      condition: {
        regexFilter: '^https?://so\\.news\\.cn/getNews.*',
        resourceTypes: ['xmlhttprequest'],
      },
    },
    {
      id: TOUTIAO_REFERER_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          { header: 'Referer', operation: 'set', value: 'https://so.toutiao.com/' },
          { header: 'Origin', operation: 'set', value: 'https://so.toutiao.com' },
        ],
      },
      condition: {
        regexFilter: '^https?://so\.toutiao\.com/search.*',
        resourceTypes: ['main_frame', 'sub_frame', 'xmlhttprequest'],
      },
    },
    {
      id: TIEBA_REFERER_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          { header: 'Referer', operation: 'set', value: 'https://tieba.baidu.com/' },
          { header: 'Origin', operation: 'set', value: 'https://tieba.baidu.com' },
        ],
      },
      condition: {
        regexFilter: '^https?://tieba\.baidu\.com/mo/q/search/thread.*',
        resourceTypes: ['xmlhttprequest'],
      },
    },
    {
      id: ZHIHU_REFERER_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          { header: 'Referer', operation: 'set', value: 'https://www.zhihu.com/search' },
          { header: 'Origin', operation: 'set', value: 'https://www.zhihu.com' },
        ],
      },
      condition: {
        regexFilter: '^https?://www\.zhihu\.com/api/(v3|v4)/(search_v3|moments/[^/]+/activities|members/[^/]+/activities).*',
        resourceTypes: ['xmlhttprequest'],
      },
    },
    {
      id: REDDIT_REFERER_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          { header: 'Referer', operation: 'set', value: 'https://www.reddit.com/search/' },
          { header: 'Origin', operation: 'set', value: 'https://www.reddit.com' },
        ],
      },
      condition: {
        regexFilter: '^https?://www\.reddit\.com/(search\.json|r/[^/]+/new\.json).*',
        resourceTypes: ['xmlhttprequest'],
      },
    },
  ],
}).then(() => {
    console.log('[Weibo] Referer 注入规则已注册');
    console.log('[Douyin] Referer 注入规则已注册');
    console.log('[Xinhua] Referer 注入规则已注册');
    console.log('[Toutiao] Referer 注入规则已注册');
    console.log('[Tieba] Referer 注入规则已注册');
    console.log('[Zhihu] Referer 注入规则已注册');
    console.log('[Reddit] Referer 注入规则已注册');
  }).catch((err) => {
    console.error('[Headers] 注册 Referer 规则失败:', err);
  });

  const syncToutiaoCookieRule = async () => {
    try {
      const [rootCookies, parentCookies, siteCookies, wwwCookies] = await Promise.all([
        browser.cookies.getAll({ domain: 'toutiao.com' }),
        browser.cookies.getAll({ domain: '.toutiao.com' }),
        browser.cookies.getAll({ domain: 'so.toutiao.com' }),
        browser.cookies.getAll({ domain: 'www.toutiao.com' }),
      ]);

      const mergedCookies = [...rootCookies, ...parentCookies, ...siteCookies, ...wwwCookies];
      const cookieValue = mergedCookies
        .filter((cookie, index, list) => list.findIndex((item) => item.name === cookie.name) === index)
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join('; ');

      if (!cookieValue) {
        await browser.declarativeNetRequest.updateDynamicRules({
          removeRuleIds: [TOUTIAO_COOKIE_RULE_ID],
        });
        console.log('[Toutiao] 未找到可用 Cookie，已移除 Cookie 注入规则');
        return;
      }

      await browser.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [TOUTIAO_COOKIE_RULE_ID],
        addRules: [
          {
            id: TOUTIAO_COOKIE_RULE_ID,
            priority: 2,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Cookie', operation: 'set', value: cookieValue },
              ],
            },
            condition: {
              regexFilter: '^https?://so\.toutiao\.com/search.*',
              resourceTypes: ['main_frame', 'sub_frame', 'xmlhttprequest'],
            },
          },
        ],
      });

      console.log('[Toutiao] Cookie 注入规则已同步');
    } catch (err) {
      console.error('[Toutiao] 同步 Cookie 规则失败:', err);
    }
  };

  syncToutiaoCookieRule();

  browser.cookies.onChanged.addListener((changeInfo) => {
    const domain = changeInfo.cookie.domain;
    if (
      domain === 'toutiao.com'
      || domain === '.toutiao.com'
      || domain === 'www.toutiao.com'
      || domain === 'so.toutiao.com'
      || domain.endsWith('.toutiao.com')
    ) {
      syncToutiaoCookieRule();
    }
  });

  const syncTiebaCookieRule = async () => {
    try {
      const [baiduCookies, rootCookies, tiebaCookies] = await Promise.all([
        browser.cookies.getAll({ domain: 'baidu.com' }),
        browser.cookies.getAll({ domain: '.baidu.com' }),
        browser.cookies.getAll({ domain: 'tieba.baidu.com' }),
      ]);

      const mergedCookies = [...baiduCookies, ...rootCookies, ...tiebaCookies];
      const cookieValue = mergedCookies
        .filter((cookie, index, list) => list.findIndex((item) => item.name === cookie.name) === index)
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join('; ');

      if (!cookieValue) {
        await browser.declarativeNetRequest.updateDynamicRules({
          removeRuleIds: [TIEBA_COOKIE_RULE_ID],
        });
        console.log('[Tieba] 未找到可用 Cookie，已移除 Cookie 注入规则');
        return;
      }

      await browser.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [TIEBA_COOKIE_RULE_ID],
        addRules: [
          {
            id: TIEBA_COOKIE_RULE_ID,
            priority: 2,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Cookie', operation: 'set', value: cookieValue },
              ],
            },
            condition: {
              regexFilter: '^https?://tieba\.baidu\.com/mo/q/search/thread.*',
              resourceTypes: ['xmlhttprequest'],
            },
          },
        ],
      });

      console.log('[Tieba] Cookie 注入规则已同步');
    } catch (err) {
      console.error('[Tieba] 同步 Cookie 规则失败:', err);
    }
  };

  syncTiebaCookieRule();

  browser.cookies.onChanged.addListener((changeInfo) => {
    const domain = changeInfo.cookie.domain;
    if (
      domain === 'baidu.com'
      || domain === '.baidu.com'
      || domain === 'tieba.baidu.com'
      || domain.endsWith('.baidu.com')
    ) {
      syncTiebaCookieRule();
    }
  });

  const syncZhihuCookieRule = async () => {
    try {
      const [rootCookies, parentCookies, siteCookies] = await Promise.all([
        browser.cookies.getAll({ domain: 'zhihu.com' }),
        browser.cookies.getAll({ domain: '.zhihu.com' }),
        browser.cookies.getAll({ domain: 'www.zhihu.com' }),
      ]);

      const mergedCookies = [...rootCookies, ...parentCookies, ...siteCookies];
      const cookieValue = mergedCookies
        .filter((cookie, index, list) => list.findIndex((item) => item.name === cookie.name) === index)
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join('; ');

      if (!cookieValue) {
        await browser.declarativeNetRequest.updateDynamicRules({
          removeRuleIds: [ZHIHU_COOKIE_RULE_ID],
        });
        console.log('[Zhihu] 未找到可用 Cookie，已移除 Cookie 注入规则');
        return;
      }

      await browser.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [ZHIHU_COOKIE_RULE_ID],
        addRules: [
          {
            id: ZHIHU_COOKIE_RULE_ID,
            priority: 2,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Cookie', operation: 'set', value: cookieValue },
              ],
            },
            condition: {
              regexFilter: '^https?://www\.zhihu\.com/api/(v3|v4)/(search_v3|moments/[^/]+/activities|members/[^/]+/activities).*',
              resourceTypes: ['xmlhttprequest'],
            },
          },
        ],
      });

      console.log('[Zhihu] Cookie 注入规则已同步');
    } catch (err) {
      console.error('[Zhihu] 同步 Cookie 规则失败:', err);
    }
  };

  syncZhihuCookieRule();

  browser.cookies.onChanged.addListener((changeInfo) => {
    const domain = changeInfo.cookie.domain;
    if (
      domain === 'zhihu.com'
      || domain === '.zhihu.com'
      || domain === 'www.zhihu.com'
      || domain.endsWith('.zhihu.com')
    ) {
      syncZhihuCookieRule();
    }
  });

  const syncRedditCookieRule = async () => {
    try {
      const [rootCookies, parentCookies, siteCookies] = await Promise.all([
        browser.cookies.getAll({ domain: 'reddit.com' }),
        browser.cookies.getAll({ domain: '.reddit.com' }),
        browser.cookies.getAll({ domain: 'www.reddit.com' }),
      ]);

      const mergedCookies = [...rootCookies, ...parentCookies, ...siteCookies];
      const cookieValue = mergedCookies
        .filter((cookie, index, list) => list.findIndex((item) => item.name === cookie.name) === index)
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join('; ');

      if (!cookieValue) {
        await browser.declarativeNetRequest.updateDynamicRules({
          removeRuleIds: [REDDIT_COOKIE_RULE_ID],
        });
        console.log('[Reddit] 未找到可用 Cookie，已移除 Cookie 注入规则');
        return;
      }

      await browser.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [REDDIT_COOKIE_RULE_ID],
        addRules: [
          {
            id: REDDIT_COOKIE_RULE_ID,
            priority: 2,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Cookie', operation: 'set', value: cookieValue },
              ],
            },
            condition: {
              regexFilter: '^https?://www\.reddit\.com/(search\.json|r/[^/]+/new\.json).*',
              resourceTypes: ['xmlhttprequest'],
            },
          },
        ],
      });

      console.log('[Reddit] Cookie 注入规则已同步');
    } catch (err) {
      console.error('[Reddit] 同步 Cookie 规则失败:', err);
    }
  };

  syncRedditCookieRule();

  browser.cookies.onChanged.addListener((changeInfo) => {
    const domain = changeInfo.cookie.domain;
    if (
      domain === 'reddit.com'
      || domain === '.reddit.com'
      || domain === 'www.reddit.com'
      || domain.endsWith('.reddit.com')
    ) {
      syncRedditCookieRule();
    }
  });

  const syncXinhuaCookieRule = async () => {
    try {
      const [rootCookies, parentCookies, siteCookies] = await Promise.all([
        browser.cookies.getAll({ domain: 'news.cn' }),
        browser.cookies.getAll({ domain: '.news.cn' }),
        browser.cookies.getAll({ domain: 'so.news.cn' }),
      ]);

      const mergedCookies = [...rootCookies, ...parentCookies, ...siteCookies];
      const cookieValue = mergedCookies
        .filter((cookie, index, list) => list.findIndex((item) => item.name === cookie.name) === index)
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join('; ');

      if (!cookieValue) {
        await browser.declarativeNetRequest.updateDynamicRules({
          removeRuleIds: [XINHUA_COOKIE_RULE_ID],
        });
        console.log('[Xinhua] 未找到可用 Cookie，已移除 Cookie 注入规则');
        return;
      }

      await browser.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [XINHUA_COOKIE_RULE_ID],
        addRules: [
          {
            id: XINHUA_COOKIE_RULE_ID,
            priority: 2,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Cookie', operation: 'set', value: cookieValue },
              ],
            },
            condition: {
              regexFilter: '^https?://so\\.news\\.cn/getNews.*',
              resourceTypes: ['xmlhttprequest'],
            },
          },
        ],
      });

      console.log('[Xinhua] Cookie 注入规则已同步');
    } catch (err) {
      console.error('[Xinhua] 同步 Cookie 规则失败:', err);
    }
  };

  syncXinhuaCookieRule();

  browser.cookies.onChanged.addListener((changeInfo) => {
    const domain = changeInfo.cookie.domain;
    if (
      domain === 'news.cn'
      || domain === '.news.cn'
      || domain === 'so.news.cn'
      || domain.endsWith('.news.cn')
    ) {
      syncXinhuaCookieRule();
    }
  });
});
