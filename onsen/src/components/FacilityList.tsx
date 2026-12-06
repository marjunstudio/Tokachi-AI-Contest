import { useEffect, useState, type ReactNode } from "react";
import { getOnsenOperatingDisplayStatus, getOperatingClock, type OperatingDisplayStatus } from "../lib/onsenOperatingStatus";
import { getSpringQuality } from "../lib/springQuality";
import type { Onsen } from "../types/onsen";
import { AdmissionPrice } from "./AdmissionPrice";
import { AosagiHeading } from "./AosagiHeading";
import { AosagiText } from "./AosagiText";
import { OperatingHours } from "./OperatingHours";
import styles from "./FacilityList.module.css";

interface FacilityListProps {
  results: Onsen[];
  selectedId: string;
  onSelectOnsen: (id: string) => void;
  favoriteIds?: ReadonlySet<string>;
  onToggleFavorite?: (id: string) => void;
}

interface FacilityRowsProps extends FacilityListProps {
  className?: string;
  favoritesOnly?: boolean;
  favoriteCount?: number;
}

const statusLabels: Record<OperatingDisplayStatus, string> = {
  open: "現在営業中",
  "closing-soon": "まもなく営業終了",
  closed: "営業時間外",
  temporary: "臨時閉業",
  unknown: "営業状況は要確認"
};

export function FacilityRows({
  results,
  selectedId,
  onSelectOnsen,
  favoriteIds,
  onToggleFavorite,
  favoritesOnly = false,
  favoriteCount = 0,
  className = ""
}: FacilityRowsProps) {
  const [clock, setClock] = useState(() => getOperatingClock(new Date()));

  useEffect(() => {
    let timer: number;
    function updateClock() {
      window.clearTimeout(timer);
      const now = new Date();
      setClock(getOperatingClock(now));
      timer = window.setTimeout(updateClock, 60_000 - now.getTime() % 60_000);
    }

    updateClock();
    document.addEventListener("visibilitychange", updateClock);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", updateClock);
    };
  }, []);

  if (!results.length) {
    const emptyMessage = favoritesOnly
      ? favoriteCount === 0
        ? "お気に入りに登録された温泉はまだありません。各施設のハートボタンから追加できます。"
        : "お気に入りの中に該当する温泉はありません。検索語や絞り込み条件を変えてください。"
      : "該当する温泉はありません。検索語や絞り込み条件を変えてください。";
    return (
      <p className={`${styles.empty} ${className}`}>
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className={`${styles.list} ${className}`} role="list" aria-label="温泉施設">
      {results.map((onsen) => {
        const { tags: springTags } = getSpringQuality(onsen.id);
        const tags = [...new Set([...springTags, ...onsen.tags])].slice(0, 2);
        const status = getOnsenOperatingDisplayStatus(onsen, clock);
        const isSelected = onsen.id === selectedId;
        const isFavorite = favoriteIds?.has(onsen.id) ?? false;
        return (
          <li key={onsen.id} className={styles.item} data-selected={isSelected || undefined}>
            <button
              type="button"
              className={styles.row}
              data-onsen-id={onsen.id}
              aria-pressed={isSelected}
              onClick={() => onSelectOnsen(onsen.id)}
            >
              <span className={styles.rowIdentity}>
                <span className={styles.rowHeading}>
                  <span className={styles.name}><AosagiText>{onsen.name}</AosagiText></span>
                  <span className={styles.price}><AdmissionPrice admission={onsen.admission} /></span>
                </span>
                <span className={styles.operatingStatus} data-status={status}>
                  <AosagiText>{statusLabels[status]}</AosagiText>
                  {(status === "open" || status === "closing-soon") && onsen.access === "宿泊者向け" && <AosagiText>（宿泊者専用）</AosagiText>}
                </span>
              </span>
              <span className={styles.meta}>
                <span><AosagiText>{`${onsen.area}・${onsen.subArea}`}</AosagiText></span>
                <OperatingHours hours={onsen.hours} />
              </span>
              {tags.length > 0 && (
                <span className={styles.tags}>
                  {tags.map((tag) => (
                    <span key={tag} className={styles.tag}><AosagiText>{tag}</AosagiText></span>
                  ))}
                </span>
              )}
            </button>
            {onToggleFavorite && (
              <button
                type="button"
                className={styles.favoriteButton}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? `${onsen.name}をお気に入りから外す` : `${onsen.name}をお気に入りに追加`}
                title={isFavorite ? "お気に入りから外す" : "お気に入りに追加"}
                onClick={() => onToggleFavorite(onsen.id)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  aria-hidden="true"
                  fill={isFavorite ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20.5s-7.5-4.7-9.3-9C1.3 8.1 3.4 4.8 6.8 4.8c2 0 3.7 1.1 5.2 2.9 1.5-1.8 3.2-2.9 5.2-2.9 3.4 0 5.5 3.3 4.1 6.7-1.8 4.3-9.3 9-9.3 9z" />
                </svg>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function FacilityList({
  results,
  selectedId,
  onSelectOnsen,
  favoriteIds,
  favoriteCount = 0,
  favoritesOnly = false,
  onToggleFavorite,
  onToggleFavoritesOnly,
  resizeHandle,
  compact
}: FacilityListProps & {
  favoriteCount?: number;
  favoritesOnly?: boolean;
  onToggleFavoritesOnly?: () => void;
  resizeHandle?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={styles.directory} data-compact={compact || undefined}>
      <header className={styles.header} data-resizable={resizeHandle ? true : undefined}>
        {resizeHandle}
        <h2 id="onsen-list-heading" tabIndex={-1}><AosagiHeading name="directory" /></h2>
        {!compact && (
          <div className={styles.headerMeta}>
            {onToggleFavoritesOnly && (
              <button
                type="button"
                className={styles.favoriteFilter}
                aria-pressed={favoritesOnly}
                onClick={onToggleFavoritesOnly}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="13"
                  height="13"
                  aria-hidden="true"
                  fill={favoritesOnly ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20.5s-7.5-4.7-9.3-9C1.3 8.1 3.4 4.8 6.8 4.8c2 0 3.7 1.1 5.2 2.9 1.5-1.8 3.2-2.9 5.2-2.9 3.4 0 5.5 3.3 4.1 6.7-1.8 4.3-9.3 9-9.3 9z" />
                </svg>
                <span><AosagiText>お気に入り</AosagiText></span>
                {favoriteCount > 0 && <span className={styles.favoriteCount}>{favoriteCount}</span>}
              </button>
            )}
            <span className={styles.count} role="status">{results.length}件</span>
          </div>
        )}
      </header>
      {!compact && (
        <FacilityRows
          results={results}
          selectedId={selectedId}
          onSelectOnsen={onSelectOnsen}
          favoriteIds={favoriteIds}
          onToggleFavorite={onToggleFavorite}
          favoritesOnly={favoritesOnly}
          favoriteCount={favoriteCount}
        />
      )}
    </div>
  );
}
