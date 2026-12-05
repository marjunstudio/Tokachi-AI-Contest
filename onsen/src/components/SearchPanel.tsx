import type {
  AreaName,
  FilterFlagKey,
  Onsen,
  SearchFilterState,
  SortKey
} from "../types/onsen";
import styles from "./SearchPanel.module.css";

// Bさん担当: 通常検索・フィルター・施設一覧パネル
interface SearchPanelProps {
  filter: SearchFilterState;
  results: Onsen[];
  selectedId: string;
  isSuggesting: boolean;
  onChangeFilter: (next: SearchFilterState) => void;
  onSelectOnsen: (id: string) => void;
  onAskAiFromFiltered: () => void;
}

const AREAS: Array<"すべて" | AreaName> = ["すべて", "帯広", "音更", "幕別"];

const FLAG_OPTIONS: Array<{ key: FilterFlagKey; label: string }> = [
  { key: "budget500", label: "500円前後" },
  { key: "richToromi", label: "とろみ強め" },
  { key: "strongSauna", label: "サウナ充実" },
  { key: "morning", label: "朝風呂" },
  { key: "lateNight", label: "23時以降" },
  { key: "familyBath", label: "家族風呂" }
];

export function SearchPanel({
  filter,
  results,
  selectedId,
  isSuggesting,
  onChangeFilter,
  onSelectOnsen,
  onAskAiFromFiltered
}: SearchPanelProps) {
  function toggleFlag(flag: FilterFlagKey) {
    const exists = filter.flags.includes(flag);
    const flags = exists
      ? filter.flags.filter((f) => f !== flag)
      : [...filter.flags, flag];
    onChangeFilter({ ...filter, flags });
  }

  function resetAll() {
    onChangeFilter({ keyword: "", area: "すべて", flags: [], sort: "default" });
  }

  return (
    <div className={styles.wrap}>
      <input
        type="search"
        className={styles.searchInput}
        value={filter.keyword}
        onChange={(e) => onChangeFilter({ ...filter, keyword: e.target.value })}
        placeholder="施設名・エリア・特徴で検索（例：ロウリュ、音更）"
        aria-label="温泉を検索"
      />

      <div className={styles.row}>
        {AREAS.map((area) => (
          <button
            key={area}
            type="button"
            className={`${styles.chip} ${filter.area === area ? styles.chipActive : ""}`}
            onClick={() => onChangeFilter({ ...filter, area })}
          >
            {area}
          </button>
        ))}
      </div>

      <div className={styles.row}>
        {FLAG_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            className={`${styles.chip} ${filter.flags.includes(opt.key) ? styles.chipActive : ""}`}
            onClick={() => toggleFlag(opt.key)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className={styles.toolbar}>
        <span className={styles.count}>{results.length} 件</span>
        <div className={styles.toolbarRight}>
          {(filter.keyword || filter.area !== "すべて" || filter.flags.length > 0) && (
            <button type="button" className={styles.resetBtn} onClick={resetAll}>
              条件クリア
            </button>
          )}
          <select
            className={styles.sortSelect}
            value={filter.sort}
            onChange={(e) =>
              onChangeFilter({ ...filter, sort: e.target.value as SortKey })
            }
            aria-label="並び替え"
          >
            <option value="default">標準順</option>
            <option value="toromi">とろみ度順</option>
            <option value="sauna">サウナ本気度順</option>
            <option value="mania">地元マニア度順</option>
          </select>
        </div>
      </div>

      {results.length > 0 && (
        <button
          type="button"
          className={styles.aiPickBtn}
          disabled={isSuggesting}
          onClick={onAskAiFromFiltered}
        >
          {isSuggesting
            ? "候補から選定中…"
            : `この ${results.length} 件からAIに今夜の1湯を選ばせる`}
        </button>
      )}

      <div className={styles.list}>
        {results.length === 0 ? (
          <p className={styles.empty}>
            条件に合う施設がありません。フィルターを緩めてみてください。
          </p>
        ) : (
          results.map((onsen) => (
            <button
              key={onsen.id}
              type="button"
              className={`${styles.card} ${onsen.id === selectedId ? styles.cardSelected : ""}`}
              onClick={() => onSelectOnsen(onsen.id)}
            >
              <div className={styles.cardTop}>
                <span className={styles.cardName}>{onsen.name}</span>
                <span className={styles.cardArea}>
                  {onsen.area}・{onsen.subArea}
                </span>
              </div>
              <div className={styles.cardMeta}>
                <span>{onsen.price}</span>
                <span>{onsen.hours}</span>
              </div>
              <div className={styles.cardTags}>
                {onsen.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className={styles.tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
