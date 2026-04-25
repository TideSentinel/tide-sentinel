import { useState, useEffect } from 'react';
import {
  Modal, ModalContent, ModalHeader, ModalBody, ModalFooter,
  Button, Card, CardBody, Checkbox,
} from '@heroui/react';

interface MediaItem {
  url: string;
  type: 'image' | 'video';
  filename: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  mediaUrls: string[];
}

function detectType(url: string): 'image' | 'video' {
  const lower = url.toLowerCase();
  if (lower.includes('.mp4') || lower.includes('.mov') || lower.includes('.webm')
    || lower.includes('video') || lower.includes('tweet_video')) {
    return 'video';
  }
  return 'image';
}

function buildFilename(url: string, index: number, type: 'image' | 'video'): string {
  try {
    const pathname = new URL(url).pathname;
    const last = pathname.split('/').pop() ?? '';
    if (last && /\.\w{2,4}$/.test(last)) return last.split('?')[0];
  } catch { /* ignore */ }
  return `media_${index + 1}.${type === 'video' ? 'mp4' : 'jpg'}`;
}

export default function MediaDownloadModal({ isOpen, onClose, mediaUrls }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [downloading, setDownloading] = useState(false);

  // 每次打开时默认全选
  useEffect(() => {
    if (isOpen) setSelected(new Set(mediaUrls));
  }, [isOpen, mediaUrls]);

  const items: MediaItem[] = mediaUrls.map((url, i) => ({
    url,
    type: detectType(url),
    filename: buildFilename(url, i, detectType(url)),
  }));

  const toggle = (url: string) => {
    const next = new Set(selected);
    next.has(url) ? next.delete(url) : next.add(url);
    setSelected(next);
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      for (const item of items.filter((m) => selected.has(m.url))) {
        await browser.downloads.download({ url: item.url, filename: item.filename, saveAs: false });
      }
    } finally {
      setDownloading(false);
      onClose();
    }
  };

  const modalClasses = {
    base: 'bg-white dark:bg-slate-900',
    header: 'border-b border-gray-100 dark:border-gray-800',
    footer: 'border-t border-gray-100 dark:border-gray-800',
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" scrollBehavior="inside" classNames={modalClasses}>
      <ModalContent>
        <ModalHeader className="text-[15px] font-bold">媒体下载</ModalHeader>
        <ModalBody>
          {items.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-[13px]">
              <div className="text-4xl mb-3">📭</div>
              <div>该帖子没有可下载的媒体资源</div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[12px] text-gray-500">
                <span>共 {items.length} 个文件</span>
                <button
                  className="text-primary text-[12px]"
                  onClick={() => setSelected(selected.size === items.length ? new Set() : new Set(mediaUrls))}
                >
                  {selected.size === items.length ? '取消全选' : '全选'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {items.map((item, i) => (
                  <Card
                    key={i}
                    shadow="none"
                    className={`cursor-pointer border-2 transition-colors ${
                      selected.has(item.url)
                        ? 'border-primary'
                        : 'border-gray-200 dark:border-gray-700'
                    }`}
                    onClick={() => toggle(item.url)}
                  >
                    <CardBody className="p-2">
                      <div className="relative">
                        {item.type === 'image' ? (
                          <img src={item.url} alt="" className="w-full h-28 object-cover rounded" />
                        ) : (
                          <video
                            src={item.url}
                            className="w-full h-28 object-cover rounded bg-black"
                            controls
                            preload="metadata"
                            onClick={(e) => e.stopPropagation()}
                          />
                        )}
                        <div className="absolute top-1 right-1 bg-white/80 dark:bg-black/60 rounded-full p-0.5">
                          <Checkbox
                            isSelected={selected.has(item.url)}
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); toggle(item.url); }}
                            onChange={() => {}}
                          />
                        </div>
                      </div>
                      <div className="text-[11px] text-gray-500 mt-1 truncate">
                        {item.type === 'image' ? '🖼️ 图片' : '🎬 视频'} · {item.filename}
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </ModalBody>
        {items.length > 0 && (
          <ModalFooter>
            <Button variant="flat" onPress={onClose} className="text-[13px]">取消</Button>
            <Button
              color="primary"
              onPress={handleDownload}
              isLoading={downloading}
              isDisabled={selected.size === 0}
              className="text-[13px]"
            >
              下载选中 ({selected.size})
            </Button>
          </ModalFooter>
        )}
      </ModalContent>
    </Modal>
  );
}
