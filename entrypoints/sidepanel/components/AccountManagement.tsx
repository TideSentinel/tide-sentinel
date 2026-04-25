import { useState, useEffect } from 'react';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Select,
  SelectItem,
  Card,
  CardBody,
  Chip,
  Switch,
} from '@heroui/react';
import type { MonitoredAccount } from '../types/monitor';
import { monitorManager } from '../monitors/MonitorManager';
import { TwitterMonitor } from '../monitors/TwitterMonitor';
import { WeiboMonitor } from '../monitors/WeiboMonitor';
import { ZhihuMonitor } from '../monitors/ZhihuMonitor';
import { RedditMonitor } from '../monitors/RedditMonitor';

interface AccountManagementProps {
  isOpen: boolean;
  onClose: () => void;
  onAccountsChange: () => void;
}

export default function AccountManagement({ isOpen, onClose, onAccountsChange }: AccountManagementProps) {
  const [accounts, setAccounts] = useState<MonitoredAccount[]>([]);
  const [platform, setPlatform] = useState<string>('twitter');
  const [accountId, setAccountId] = useState<string>('');
  const [accountName, setAccountName] = useState<string>('');
  const [validating, setValidating] = useState<boolean>(false);
  const [twitterLoggedIn, setTwitterLoggedIn] = useState<boolean>(false);
  const [weiboLoggedIn, setWeiboLoggedIn] = useState<boolean>(false);
  const [zhihuLoggedIn, setZhihuLoggedIn] = useState<boolean>(false);
  const [redditLoggedIn, setRedditLoggedIn] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      loadAccounts();
      checkTwitterLogin();
      checkWeiboLogin();
      checkZhihuLogin();
      checkRedditLogin();
    }
  }, [isOpen]);

  const checkTwitterLogin = async () => {
    const twitterMonitor = new TwitterMonitor();
    const isLoggedIn = await twitterMonitor.checkLoginStatus();
    setTwitterLoggedIn(isLoggedIn);
  };

  const checkWeiboLogin = async () => {
    const weiboMonitor = new WeiboMonitor();
    const isLoggedIn = await weiboMonitor.checkLoginStatus();
    setWeiboLoggedIn(isLoggedIn);
  };

  const checkZhihuLogin = async () => {
    const zhihuMonitor = new ZhihuMonitor();
    const isLoggedIn = await zhihuMonitor.checkLoginStatus();
    setZhihuLoggedIn(isLoggedIn);
  };

  const checkRedditLogin = async () => {
    const redditMonitor = new RedditMonitor();
    const isLoggedIn = await redditMonitor.checkLoginStatus();
    setRedditLoggedIn(isLoggedIn);
  };

  const loadAccounts = async () => {
    const result = await browser.storage.local.get('monitoredAccounts');
    setAccounts(Array.isArray(result.monitoredAccounts) ? result.monitoredAccounts as MonitoredAccount[] : []);
  };

  const handleAdd = async () => {
    if (!accountId.trim()) {
      alert('请输入账号 ID');
      return;
    }

    if (platform === 'twitter' && !twitterLoggedIn) {
      const shouldOpenTwitter = confirm(
        '需要先登录 Twitter 才能添加监控。\n\n点击"确定"打开 Twitter 登录页面。'
      );
      if (shouldOpenTwitter) {
        window.open('https://x.com/login', '_blank');
      }
      return;
    }

    if (platform === 'weibo' && !weiboLoggedIn) {
      const shouldOpenWeibo = confirm(
        '需要先登录微博才能添加监控。\n\n点击"确定"打开微博登录页面。'
      );
      if (shouldOpenWeibo) {
        window.open('https://weibo.com/login.php', '_blank');
      }
      return;
    }

    if (platform === 'zhihu' && !zhihuLoggedIn) {
      const shouldOpenZhihu = confirm(
        '需要先登录知乎才能添加监控。\n\n点击"确定"打开知乎页面。'
      );
      if (shouldOpenZhihu) {
        window.open('https://www.zhihu.com/', '_blank');
      }
      return;
    }

    if (platform === 'reddit' && !redditLoggedIn) {
      const shouldOpenReddit = confirm(
        '需要先登录 Reddit 才能添加监控。\n\n点击"确定"打开 Reddit 页面。'
      );
      if (shouldOpenReddit) {
        window.open('https://www.reddit.com/', '_blank');
      }
      return;
    }

    setValidating(true);
    const isValid = await monitorManager.validateAccount(platform, accountId.trim());
    setValidating(false);

    if (!isValid) {
      alert('账号验证失败，请检查账号 ID 是否正确');
      return;
    }

    const newAccount: MonitoredAccount = {
      id: `${platform}-${accountId}-${Date.now()}`,
      platform: platform as any,
      accountId: accountId.trim(),
      accountName: accountName.trim() || accountId.trim(),
      enabled: true,
      addedAt: new Date().toISOString(),
    };

    const updatedAccounts = [...accounts, newAccount];
    await browser.storage.local.set({ monitoredAccounts: updatedAccounts });
    setAccounts(updatedAccounts);
    setAccountId('');
    setAccountName('');
    onAccountsChange();
  };

  const handleToggle = async (id: string) => {
    const updatedAccounts = accounts.map(acc =>
      acc.id === id ? { ...acc, enabled: !acc.enabled } : acc
    );
    await browser.storage.local.set({ monitoredAccounts: updatedAccounts });
    setAccounts(updatedAccounts);
    onAccountsChange();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个监控账号吗？')) {
      return;
    }
    const updatedAccounts = accounts.filter(acc => acc.id !== id);
    await browser.storage.local.set({ monitoredAccounts: updatedAccounts });
    setAccounts(updatedAccounts);
    onAccountsChange();
  };

  const platformLabels: Record<string, string> = {
    twitter: 'Twitter/X',
    weibo: '微博',
    instagram: 'Instagram',
    youtube: 'YouTube',
    zhihu: '知乎',
    reddit: 'Reddit',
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      scrollBehavior="inside"
      placement="center"
      classNames={{
        base: "bg-white dark:bg-slate-900",
        header: "border-b border-gray-100 dark:border-gray-800",
        body: "py-4",
        footer: "border-t border-gray-100 dark:border-gray-800",
      }}
    >
      <ModalContent>
        <ModalHeader className="text-[16px] font-bold">账号监控管理</ModalHeader>
        <ModalBody>
          <Card radius="lg" className="bg-amber-50 dark:bg-amber-950 border-none mb-4">
            <CardBody className="p-3">
              <div className="text-[12px] text-amber-700 dark:text-amber-300">
                为避免触发反爬策略，添加对应平台监控时，最好处于登录状态。
              </div>
            </CardBody>
          </Card>

          {/* Twitter 登录提示 */}
          {platform === 'twitter' && !twitterLoggedIn && (
            <Card radius="lg" className="bg-orange-50 dark:bg-orange-950 border-none mb-4">
              <CardBody className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] text-orange-700 dark:text-orange-300">
                      ⚠️ 未检测到 Twitter 登录状态
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      color="primary"
                      variant="flat"
                      className="text-[11px]"
                      onPress={() => window.open('https://x.com/login', '_blank')}
                    >
                      去登录
                    </Button>
                    <Button
                      size="sm"
                      color="success"
                      variant="flat"
                      className="text-[11px]"
                      onPress={checkTwitterLogin}
                    >
                      刷新状态
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {/* 微博登录提示 */}
          {platform === 'weibo' && !weiboLoggedIn && (
            <Card radius="lg" className="bg-orange-50 dark:bg-orange-950 border-none mb-4">
              <CardBody className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] text-orange-700 dark:text-orange-300">
                      ⚠️ 未检测到微博登录状态，请登录微博(weibo.com)后刷新
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      color="primary"
                      variant="flat"
                      className="text-[11px]"
                      onPress={() => window.open('https://weibo.com/login.php', '_blank')}
                    >
                      去登录
                    </Button>
                    <Button
                      size="sm"
                      color="success"
                      variant="flat"
                      className="text-[11px]"
                      onPress={checkWeiboLogin}
                    >
                      刷新状态
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {platform === 'zhihu' && !zhihuLoggedIn && (
            <Card radius="lg" className="bg-cyan-50 dark:bg-cyan-950 border-none mb-4">
              <CardBody className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] text-cyan-700 dark:text-cyan-300">
                      ⚠️ 未检测到知乎登录状态
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      color="primary"
                      variant="flat"
                      className="text-[11px]"
                      onPress={() => window.open('https://www.zhihu.com/', '_blank')}
                    >
                      去登录
                    </Button>
                    <Button
                      size="sm"
                      color="success"
                      variant="flat"
                      className="text-[11px]"
                      onPress={checkZhihuLogin}
                    >
                      刷新状态
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {platform === 'reddit' && !redditLoggedIn && (
            <Card radius="lg" className="bg-orange-50 dark:bg-orange-950 border-none mb-4">
              <CardBody className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] text-orange-700 dark:text-orange-300">
                      ⚠️ 未检测到 Reddit 登录状态
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      color="primary"
                      variant="flat"
                      className="text-[11px]"
                      onPress={() => window.open('https://www.reddit.com/', '_blank')}
                    >
                      去登录
                    </Button>
                    <Button
                      size="sm"
                      color="success"
                      variant="flat"
                      className="text-[11px]"
                      onPress={checkRedditLogin}
                    >
                      刷新状态
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {/* 添加账号表单 */}
          <div className="space-y-3 mb-6">
            <h3 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100">添加监控账号</h3>

            <Select
              label="平台"
              selectedKeys={[platform]}
              onChange={(e) => setPlatform(e.target.value)}
              size="sm"
              classNames={{
                label: "text-[12px]",
                value: "text-[13px]",
              }}
            >
              {monitorManager.getSupportedPlatforms().map(p => (
                <SelectItem key={p} textValue={platformLabels[p] || p}>
                  <span className="inline-flex items-center gap-2">
                    {platformIcons[p] ? (
                      <img src={platformIcons[p]} alt={platformLabels[p] || p} className="w-4 h-4 rounded-sm object-cover" />
                    ) : (
                      <span>{platformEmojis[p]}</span>
                    )}
                    <span>{platformLabels[p] || p}</span>
                  </span>
                </SelectItem>
              ))}
            </Select>

            <Input
              label={
                platform === 'youtube'
                  ? '频道 Handle'
                  : platform === 'weibo'
                  ? '用户 UID'
                  : platform === 'zhihu'
                  ? '用户 url_token'
                  : platform === 'reddit'
                  ? '社区名称'
                  : '用户名（screen_name）'
              }
              placeholder={
                platform === 'youtube'
                  ? '例如：@MrBeast'
                  : platform === 'weibo'
                  ? '例如：2998966864'
                  : platform === 'zhihu'
                  ? '例如：openai'
                  : platform === 'reddit'
                  ? '例如：China_irl'
                  : '例如：elonmusk'
              }
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              size="sm"
              description={
                platform === 'youtube'
                  ? '输入 YouTube 频道 handle，可以带或不带 @ 符号'
                  : platform === 'weibo'
                  ? '输入微博用户的数字 UID，可从用户主页 URL 中获取'
                  : platform === 'zhihu'
                  ? '输入知乎用户主页中的 url_token，例如 https://www.zhihu.com/people/openai 中的 openai'
                  : platform === 'reddit'
                  ? '输入 Reddit 社区名称，不需要带 r/，例如 China_irl'
                  : '输入 Twitter 用户名，不需要 @ 符号'
              }
              classNames={{
                label: "text-[12px]",
                input: "text-[13px]",
                description: "text-[11px]",
              }}
            />

            <Input
              label="显示名称（可选）"
              placeholder="例如：Elon Musk"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              size="sm"
              classNames={{
                label: "text-[12px]",
                input: "text-[13px]",
              }}
            />

            <Button
              color="primary"
              onPress={handleAdd}
              isLoading={validating}
              className="w-full text-[13px]"
            >
              {validating ? '验证中...' : '添加账号'}
            </Button>
          </div>

          {/* 已监控账号列表 */}
          <div className="space-y-3">
            <h3 className="text-[14px] font-semibold text-gray-900 dark:text-gray-100">
              已监控账号 ({accounts.length})
            </h3>

            {accounts.length === 0 ? (
              <Card radius="lg" className="border-none bg-gray-50 dark:bg-gray-800">
                <CardBody className="p-6 text-center">
                  <div className="text-gray-400 text-[13px]">
                    <div className="text-3xl mb-2">👁️</div>
                    <div>暂无监控账号</div>
                  </div>
                </CardBody>
              </Card>
            ) : (
              <div className="space-y-2">
                {accounts.map(account => (
                  <Card
                    key={account.id}
                    radius="lg"
                    className="border-none bg-white dark:bg-slate-900 shadow-sm"
                  >
                    <CardBody className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <Chip
                            size="sm"
                            variant="flat"
                            color="primary"
                            className="text-[11px]"
                          >
                            <span className="inline-flex items-center gap-2">
                              {platformIcons[account.platform] ? (
                                <img src={platformIcons[account.platform]} alt={platformLabels[account.platform]} className="w-4 h-4 rounded-sm object-cover" />
                              ) : (
                                <span>{platformEmojis[account.platform]}</span>
                              )}
                              <span>{platformLabels[account.platform]}</span>
                            </span>
                          </Chip>
                          <div className="flex-1 min-w-0">
                            <div className="text-[13px] font-medium text-gray-900 dark:text-gray-100 truncate">
                              {account.accountName}
                            </div>
                            <div className="text-[11px] text-gray-500 truncate">
                              @{account.accountId}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            size="sm"
                            isSelected={account.enabled}
                            onValueChange={() => handleToggle(account.id)}
                          />
                          <Button
                            isIconOnly
                            size="sm"
                            variant="light"
                            color="danger"
                            onPress={() => handleDelete(account.id)}
                          >
                            🗑️
                          </Button>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button color="primary" onPress={onClose} className="text-[13px]">
            完成
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
