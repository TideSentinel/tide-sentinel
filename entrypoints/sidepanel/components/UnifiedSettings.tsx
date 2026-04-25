import { useEffect, useState } from 'react';
import { Button, Card, CardBody, Divider, Input, Switch, Textarea } from '@heroui/react';

const MAX_HISTORY_STORAGE_BYTES = 100 * 1024 * 1024;

interface UnifiedSettingsProps {
  onSave?: () => void;
}

interface SettingsState {
  hotRefreshInterval: number;
  hotKeywordEnabled: boolean;
  hotKeywords: string;
  accountMonitorInterval: number;
  accountNotifyEnabled: boolean;
  accountKeywordEnabled: boolean;
  accountKeywords: string;
  platformMonitorInterval: number;
  platformNotifyEnabled: boolean;
  platformKeywordEnabled: boolean;
  platformKeywords: string;
  historyRetentionDays: number;
  historyAutoCleanup: boolean;
}

const DEFAULT_SETTINGS: SettingsState = {
  hotRefreshInterval: 10,
  hotKeywordEnabled: false,
  hotKeywords: '',
  accountMonitorInterval: 10,
  accountNotifyEnabled: true,
  accountKeywordEnabled: false,
  accountKeywords: '',
  platformMonitorInterval: 10,
  platformNotifyEnabled: true,
  platformKeywordEnabled: false,
  platformKeywords: '',
  historyRetentionDays: 7,
  historyAutoCleanup: true,
};

export default function UnifiedSettings({ onSave }: UnifiedSettingsProps) {
  const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{ used: number; total: number } | null>(null);

  useEffect(() => {
    void loadSettings();
  }, []);

  const loadSettings = async () => {
    const result = await browser.storage.local.get([
      'hotRefreshInterval',
      'keywordEnabled',
      'keywords',
      'monitorInterval',
      'monitorNotifyEnabled',
      'accountKeywordEnabled',
      'accountKeywords',
      'platformMonitorInterval',
      'platformMonitorNotifyEnabled',
      'platformKeywordEnabled',
      'platformKeywords',
      'historyRetentionDays',
      'historyAutoCleanup',
      'historyRecords',
    ]);

    setSettings({
      hotRefreshInterval: typeof result.hotRefreshInterval === 'number' ? result.hotRefreshInterval : 10,
      hotKeywordEnabled: typeof result.keywordEnabled === 'boolean' ? result.keywordEnabled : false,
      hotKeywords: typeof result.keywords === 'string' ? result.keywords : '',
      accountMonitorInterval: typeof result.monitorInterval === 'number' ? result.monitorInterval : 10,
      accountNotifyEnabled: result.monitorNotifyEnabled !== false,
      accountKeywordEnabled: typeof result.accountKeywordEnabled === 'boolean' ? result.accountKeywordEnabled : false,
      accountKeywords: typeof result.accountKeywords === 'string' ? result.accountKeywords : '',
      platformMonitorInterval: typeof result.platformMonitorInterval === 'number' ? result.platformMonitorInterval : 10,
      platformNotifyEnabled: result.platformMonitorNotifyEnabled !== false,
      platformKeywordEnabled: typeof result.platformKeywordEnabled === 'boolean' ? result.platformKeywordEnabled : false,
      platformKeywords: typeof result.platformKeywords === 'string' ? result.platformKeywords : '',
      historyRetentionDays: typeof result.historyRetentionDays === 'number' ? result.historyRetentionDays : 7,
      historyAutoCleanup: result.historyAutoCleanup !== false,
    });

    try {
      const historyBytes = new TextEncoder().encode(JSON.stringify(result.historyRecords ?? [])).length;
      setStorageInfo({ used: historyBytes, total: MAX_HISTORY_STORAGE_BYTES });
    } catch {
      setStorageInfo(null);
    }
  };

  const handleSave = async () => {
    if (settings.hotRefreshInterval < 1 || settings.accountMonitorInterval < 1 || settings.platformMonitorInterval < 1) {
      alert('监控间隔不能小于 1 分钟');
      return;
    }

    setSaving(true);
    try {
      await browser.storage.local.set({
        hotRefreshInterval: settings.hotRefreshInterval,
        keywordEnabled: settings.hotKeywordEnabled,
        keywords: settings.hotKeywords,
        monitorInterval: settings.accountMonitorInterval,
        monitorNotifyEnabled: settings.accountNotifyEnabled,
        accountKeywordEnabled: settings.accountKeywordEnabled,
        accountKeywords: settings.accountKeywords,
        platformMonitorInterval: settings.platformMonitorInterval,
        platformMonitorNotifyEnabled: settings.platformNotifyEnabled,
        platformKeywordEnabled: settings.platformKeywordEnabled,
        platformKeywords: settings.platformKeywords,
        historyRetentionDays: settings.historyRetentionDays,
        historyAutoCleanup: settings.historyAutoCleanup,
      });
      onSave?.();
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleClearHistory = async () => {
    if (!confirm('确定要清空所有历史记录吗？此操作不可恢复。')) {
      return;
    }

    await browser.storage.local.set({ historyRecords: [] });
    setStorageInfo({ used: 0, total: MAX_HISTORY_STORAGE_BYTES });
    await loadSettings();
    onSave?.();
  };

  const renderKeywordBlock = (
    enabledKey: 'hotKeywordEnabled' | 'accountKeywordEnabled' | 'platformKeywordEnabled',
    keywordsKey: 'hotKeywords' | 'accountKeywords' | 'platformKeywords',
    description: string,
  ) => (
    <>
      <Card radius="lg" className="border-none bg-gray-50 dark:bg-gray-800">
        <CardBody className="p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-medium text-gray-900 dark:text-gray-100">关键字监控</div>
              <div className="text-[11px] text-gray-500 mt-1">{description}</div>
            </div>
            <Switch isSelected={settings[enabledKey]} onValueChange={(value) => updateSetting(enabledKey, value)} />
          </div>
        </CardBody>
      </Card>
      <Textarea
        label="监控关键字（每行一个）"
        placeholder={'例如：\n人工智能\n地缘政治\n新能源'}
        value={settings[keywordsKey]}
        onChange={(e) => updateSetting(keywordsKey, e.target.value)}
        minRows={5}
        isDisabled={!settings[enabledKey]}
        classNames={{
          label: 'text-[12px]',
          input: 'text-[13px]',
        }}
      />
    </>
  );

  return (
    <div className="space-y-4">
      <Card radius="lg" className="border-none bg-slate-50 dark:bg-slate-900">
        <CardBody className="p-3 text-[12px] text-slate-600 dark:text-slate-300">
          这里用于统一配置热点新闻、账号监控和平台监控功能，包括刷新间隔、通知和关键字监控规则。
        </CardBody>
      </Card>

      <Card radius="lg" className="border-none bg-white/70 dark:bg-slate-900/70">
        <CardBody className="p-4 space-y-4">
          <div>
            <div className="text-[15px] font-semibold">热点新闻设置</div>
            <div className="text-[12px] text-gray-500 mt-1">用于控制热点新闻自动刷新和标题关键字提醒。</div>
          </div>
          <Input
            type="number"
            label="自动刷新间隔（分钟）"
            value={String(settings.hotRefreshInterval)}
            onChange={(e) => updateSetting('hotRefreshInterval', Number(e.target.value))}
            min={1}
            max={60}
            size="sm"
            classNames={{ label: 'text-[12px]', input: 'text-[13px]' }}
          />
          {renderKeywordBlock('hotKeywordEnabled', 'hotKeywords', '当热点标题命中关键字时发出提醒。')}
        </CardBody>
      </Card>

      <Card radius="lg" className="border-none bg-white/70 dark:bg-slate-900/70">
        <CardBody className="p-4 space-y-4">
          <div>
            <div className="text-[15px] font-semibold">帐号监控设置</div>
            <div className="text-[12px] text-gray-500 mt-1">用于控制账号动态抓取间隔、通知与关键字过滤。</div>
          </div>
          <Input
            type="number"
            label="监控时间间隔（分钟）"
            value={String(settings.accountMonitorInterval)}
            onChange={(e) => updateSetting('accountMonitorInterval', Number(e.target.value))}
            min={1}
            max={60}
            size="sm"
            classNames={{ label: 'text-[12px]', input: 'text-[13px]' }}
          />
          <Card radius="lg" className="border-none bg-emerald-50 dark:bg-emerald-950">
            <CardBody className="p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-medium text-emerald-700 dark:text-emerald-300">新数据通知</div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">开启后，新动态会发送系统通知。</div>
                </div>
                <Switch isSelected={settings.accountNotifyEnabled} onValueChange={(value) => updateSetting('accountNotifyEnabled', value)} />
              </div>
            </CardBody>
          </Card>
          {renderKeywordBlock('accountKeywordEnabled', 'accountKeywords', '开启后，仅当新动态命中关键字时才发送关键字提醒。')}
        </CardBody>
      </Card>

      <Card radius="lg" className="border-none bg-white/70 dark:bg-slate-900/70">
        <CardBody className="p-4 space-y-4">
          <div>
            <div className="text-[15px] font-semibold">平台监控设置</div>
            <div className="text-[12px] text-gray-500 mt-1">用于控制关键字检索轮询、通知和平台舆情关键词提醒。</div>
          </div>
          <Input
            type="number"
            label="监控时间间隔（分钟）"
            value={String(settings.platformMonitorInterval)}
            onChange={(e) => updateSetting('platformMonitorInterval', Number(e.target.value))}
            min={1}
            max={60}
            size="sm"
            classNames={{ label: 'text-[12px]', input: 'text-[13px]' }}
          />
          <Card radius="lg" className="border-none bg-emerald-50 dark:bg-emerald-950">
            <CardBody className="p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-medium text-emerald-700 dark:text-emerald-300">新数据通知</div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">开启后，平台检索发现新的结果就会发送系统通知；即使关闭下方关键字监控，这个提醒仍然会生效。</div>
                </div>
                <Switch isSelected={settings.platformNotifyEnabled} onValueChange={(value) => updateSetting('platformNotifyEnabled', value)} />
              </div>
            </CardBody>
          </Card>
          {renderKeywordBlock('platformKeywordEnabled', 'platformKeywords', '开启后，会额外按这里填写的关键字进行匹配；关闭后仅关闭关键字匹配提醒，不影响上方“新数据通知”。')}
        </CardBody>
      </Card>

      <Card radius="lg" className="border-none bg-white/70 dark:bg-slate-900/70">
        <CardBody className="p-4 space-y-4">
          <div>
            <div className="text-[15px] font-semibold">历史记录设置</div>
            <div className="text-[12px] text-gray-500 mt-1">用于控制历史快照保留时长、自动清理和存储占用。</div>
          </div>
          <Input
            type="number"
            label="保留天数"
            value={String(settings.historyRetentionDays)}
            onChange={(e) => updateSetting('historyRetentionDays', Number(e.target.value))}
            min={1}
            max={30}
            size="sm"
            classNames={{ label: 'text-[12px]', input: 'text-[13px]' }}
          />
          <Card radius="lg" className="border-none bg-violet-50 dark:bg-violet-950">
            <CardBody className="p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-medium text-violet-700 dark:text-violet-300">自动清理过期记录</div>
                  <div className="text-[11px] text-violet-600 dark:text-violet-400 mt-1">定期清理超过保留天数的历史记录。</div>
                </div>
                <Switch isSelected={settings.historyAutoCleanup} onValueChange={(value) => updateSetting('historyAutoCleanup', value)} />
              </div>
            </CardBody>
          </Card>
          {storageInfo && (
            <Card radius="lg" className="border-none bg-blue-50 dark:bg-blue-950">
              <CardBody className="p-3 text-[12px] text-blue-700 dark:text-blue-300">
                存储占用：{formatBytes(storageInfo.used)} / {formatBytes(storageInfo.total)}
              </CardBody>
            </Card>
          )}
          <Button color="danger" variant="flat" onPress={handleClearHistory}>
            清空所有历史记录
          </Button>
        </CardBody>
      </Card>

      <Divider />

      <div className="flex justify-end">
        <Button color="primary" onPress={handleSave} isLoading={saving}>
          保存全部设置
        </Button>
      </div>
    </div>
  );
}
