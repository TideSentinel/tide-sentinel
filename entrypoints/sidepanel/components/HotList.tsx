import type { HotItem } from '../types';
import type { FavoriteItem } from './FavoriteList';
import { openSafeUrl } from '../utils/openUrl';

interface HotListProps {
  items: HotItem[];
  loading: boolean;
  readItems: Set<string>;
  onMarkAsRead: (itemId: string) => void;
  favoriteItems: FavoriteItem[];
  onAddFavorite: (itemId: string, type: 'hot' | 'monitor', data: HotItem) => void;
  onRemoveFavorite: (itemId: string) => void;
}

export default function HotList({ items, loading, readItems, onMarkAsRead, favoriteItems, onAddFavorite, onRemoveFavorite }: HotListProps) {
  if (loading) {
    return (
      <div className="hot-list-loading">
        <div className="spinner"></div>
        <p>加载中...</p>
      </div>
    );
  }

  // 确保 items 是数组
  const itemsArray = Array.isArray(items) ? items : [];

  if (itemsArray.length === 0) {
    return (
      <div className="hot-list-empty">
        <p>暂无热点数据</p>
      </div>
    );
  }

  const handleItemClick = (item: HotItem) => {
    const itemId = `${item.platform}-${item.topic_id}`;
    onMarkAsRead(itemId);

    if (item.url) {
      openSafeUrl(item.url);
    }
  };

  const handleFavoriteClick = (e: React.MouseEvent, item: HotItem) => {
    e.stopPropagation();
    const itemId = `${item.platform}-${item.topic_id}`;
    const isFavorited = favoriteItems.some(fav => fav.id === itemId);

    if (isFavorited) {
      onRemoveFavorite(itemId);
    } else {
      onAddFavorite(itemId, 'hot', item);
    }
  };

  return (
    <div className="hot-list">
      {itemsArray.map((item, index) => {
        const itemId = `${item.platform}-${item.topic_id}`;
        const isRead = readItems.has(itemId);
        const isFavorited = favoriteItems.some(fav => fav.id === itemId);

        return (
          <div
            key={item.id || index}
            className={`hot-item ${isRead ? 'read' : ''}`}
            onClick={() => handleItemClick(item)}
          >
            <div className="hot-item-rank">
              {item.rank || index + 1}
            </div>
            <div className="hot-item-content">
              <h3 className="hot-item-title">{item.title}</h3>
              <div className="hot-item-meta">
                <span className="hot-item-platform">{item.platform}</span>
                {item.extra?.hot_value && (
                  <span className="hot-item-value">
                    🔥 {Number(item.extra.hot_value).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
            <button
              className={`favorite-btn ${isFavorited ? 'favorited' : ''}`}
              onClick={(e) => handleFavoriteClick(e, item)}
              title={isFavorited ? '取消收藏' : '收藏'}
            >
              {isFavorited ? '⭐' : '☆'}
            </button>
          </div>
        );
      })}
    </div>
  );
}
