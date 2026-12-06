import { useEffect, useState, type ReactNode } from "react";
import { getOnsenOperatingStatus, getOperatingClock, type OperatingStatus } from "../lib/onsenOperatingStatus";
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
}

interface FacilityRowsProps extends FacilityListProps {
  className?: string;
}

const statusLabels: Record<OperatingStatus, string> = {
  open: "現在営業中",
  closed: "営業時間外",
  temporary: "臨時閉業",
  unknown: "営業状況は要確認"
};

export function FacilityRows({
  results,
  selectedId,
  onSelectOnsen,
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
    return (
      <p className={`${styles.empty} ${className}`}>
        該当する温泉はありません。検索語や絞り込み条件を変えてください。
      </p>
    );
  }

  return (
    <ul className={`${styles.list} ${className}`} role="list" aria-label="温泉施設">
      {results.map((onsen) => {
        const { tags: springTags } = getSpringQuality(onsen.id);
        const tags = [...new Set([...springTags, ...onsen.tags])].slice(0, 2);
        const status = getOnsenOperatingStatus(onsen, clock);
        return (
          <li key={onsen.id}>
            <button
              type="button"
              className={styles.row}
              data-onsen-id={onsen.id}
              aria-pressed={onsen.id === selectedId}
              onClick={() => onSelectOnsen(onsen.id)}
            >
              <span className={styles.rowIdentity}>
                <span className={styles.rowHeading}>
                  <span className={styles.name}><AosagiText>{onsen.name}</AosagiText></span>
                  <span className={styles.price}><AdmissionPrice admission={onsen.admission} /></span>
                </span>
                <span className={styles.operatingStatus} data-status={status}>
                  <AosagiText>{statusLabels[status]}</AosagiText>
                  {status === "open" && onsen.access === "宿泊者向け" && <AosagiText>（宿泊者専用）</AosagiText>}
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
          </li>
        );
      })}
    </ul>
  );
}

export function FacilityList({
  results, selectedId, onSelectOnsen, resizeHandle, compact
}: FacilityListProps & { resizeHandle?: ReactNode; compact?: boolean }) {
  return (
    <div className={styles.directory} data-compact={compact || undefined}>
      <header className={styles.header} data-resizable={resizeHandle ? true : undefined}>
        {resizeHandle}
        <h2 id="onsen-list-heading" tabIndex={-1}><AosagiHeading name="directory" /></h2>
        {!compact && <span className={styles.count} role="status">{results.length}件</span>}
      </header>
      {!compact && <FacilityRows results={results} selectedId={selectedId} onSelectOnsen={onSelectOnsen} />}
    </div>
  );
}
