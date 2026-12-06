import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent
} from "react";
import type {
  FilterFlagKey,
  Onsen,
  SearchFilterState,
  SortKey
} from "../types/onsen";
import { TOKACHI_AREAS } from "../types/onsen";
import { FacilityRows } from "./FacilityList";
import { AosagiText } from "./AosagiText";
import { OnsenLoader } from "./OnsenLoader";
import styles from "./SearchPanel.module.css";

// Bさん担当: 通常検索・フィルター・施設一覧パネル
interface SearchPanelProps {
  compact?: boolean;
  filter: SearchFilterState;
  results: Onsen[];
  selectedId: string;
  isSuggesting: boolean;
  onChangeFilter: (next: SearchFilterState) => void;
  onSelectOnsen: (id: string) => void;
  onAskAiFromFiltered: () => void;
  onShowResults?: () => void;
}

const FLAG_OPTIONS: Array<{ key: FilterFlagKey; label: string }> = [
  { key: "budget500", label: "550円以下" },
  { key: "richToromi", label: "とろみ強め" },
  { key: "strongSauna", label: "サウナ充実" },
  { key: "morning", label: "朝風呂" },
  { key: "lateNight", label: "23時以降" },
  { key: "familyBath", label: "家族風呂" }
];

export function SearchPanel({
  compact: floating = false,
  filter,
  results,
  selectedId,
  isSuggesting,
  onChangeFilter,
  onSelectOnsen,
  onAskAiFromFiltered,
  onShowResults
}: SearchPanelProps) {
  const dayUseCount = results.filter((onsen) => onsen.access === "日帰り入浴").length;
  const hasFilters = Boolean(filter.keyword || filter.area !== "すべて" || filter.flags.length || filter.sort !== "default");
  const search = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const disclosureButton = useRef<HTMLButtonElement>(null);
  const filterDisclosure = useRef<HTMLDetailsElement>(null);
  const searchId = useId();
  const optionsId = useId();
  const [expanded, setExpanded] = useState(false);
  const shortcut = typeof navigator !== "undefined" && /Macintosh/.test(navigator.userAgent) ? "⌘ K" : "Ctrl K";

  useLayoutEffect(() => {
    if (!floating) setExpanded(false);
  }, [floating]);

  useLayoutEffect(() => {
    const disclosure = filterDisclosure.current;
    if (!disclosure) return;

    const compact = window.matchMedia("(max-width: 640px)");
    const syncDisclosure = () => {
      disclosure.open = !compact.matches;
    };
    syncDisclosure();
    compact.addEventListener("change", syncDisclosure);
    return () => compact.removeEventListener("change", syncDisclosure);
  }, []);

  useEffect(() => {
    if (!floating) return;

    function focusSearch(event: KeyboardEvent) {
      const input = searchInput.current;
      if (!input?.getClientRects().length || event.defaultPrevented || event.isComposing) return;
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "k") return;

      event.preventDefault();
      setExpanded(true);
      input.focus();
    }

    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, [floating]);

  useEffect(() => {
    if (!floating || !expanded) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !search.current?.contains(event.target)) {
        setExpanded(false);
      }
    }

    document.addEventListener("pointerdown", dismissOutside, true);
    return () => document.removeEventListener("pointerdown", dismissOutside, true);
  }, [expanded, floating]);

  function openSearch() {
    if (floating) setExpanded(true);
  }

  function closeSearch() {
    if (!floating) return;

    if (document.activeElement !== searchInput.current) {
      disclosureButton.current?.focus({ preventScroll: true });
    }
    setExpanded(false);
  }

  function handleSearchKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!floating || !expanded || event.key !== "Escape" || event.nativeEvent.isComposing) return;

    event.preventDefault();
    event.stopPropagation();
    closeSearch();
  }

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
    <div
      className={styles.wrap}
      data-compact={floating || undefined}
      ref={search}
      role="search"
      aria-label="温泉"
      onKeyDown={handleSearchKey}
      onBlur={(event) => {
        if (floating && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setExpanded(false);
        }
      }}
    >
      <div className={styles.field}>
        <label className={floating ? styles.visuallyHidden : styles.fieldLabel} htmlFor={searchId}>
          {floating ? "温泉を検索" : "キーワード"}
        </label>
        <div className={styles.searchControl}>
          <span className={styles.searchIcon} aria-hidden="true" />
          <input
            id={searchId}
            ref={searchInput}
            type="search"
            className={styles.searchInput}
            value={filter.keyword}
            onFocus={openSearch}
            onClick={openSearch}
            onChange={(event) => {
              openSearch();
              onChangeFilter({ ...filter, keyword: event.target.value });
            }}
            onKeyDown={(event) => {
              if (!floating || event.key !== "Enter" || event.nativeEvent.isComposing || results.length !== 1) return;

              event.preventDefault();
              closeSearch();
              onSelectOnsen(results[0].id);
            }}
            aria-keyshortcuts={floating ? "Meta+K Control+K" : undefined}
            placeholder={floating ? "施設名・泉質・特徴で検索" : "施設名・泉質・特徴"}
          />
          {floating && (
            <>
              {filter.keyword ? (
                <button
                  type="button"
                  className={styles.clearKeyword}
                  aria-label="検索語を消去"
                  onClick={() => {
                    onChangeFilter({ ...filter, keyword: "" });
                    searchInput.current?.focus({ preventScroll: true });
                  }}
                >
                  <span aria-hidden="true">×</span>
                </button>
              ) : (
                <kbd className={styles.shortcut} aria-hidden="true">{shortcut}</kbd>
              )}
              <button
                ref={disclosureButton}
                type="button"
                className={styles.disclosureButton}
                aria-label="検索条件"
                aria-expanded={expanded}
                aria-controls={optionsId}
                onClick={() => setExpanded((previous) => !previous)}
              />
            </>
          )}
        </div>
      </div>

      <div className={styles.searchOptions} id={optionsId} hidden={floating && !expanded}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}><AosagiText>市町村</AosagiText></span>
          <select
            className={styles.areaSelect}
            value={filter.area}
            onChange={(e) => onChangeFilter({ ...filter, area: e.target.value as SearchFilterState["area"] })}
          >
            <option value="すべて">十勝全域</option>
            {TOKACHI_AREAS.map((area) => (
              <option key={area} value={area}>
                {area}{area === "帯広" ? "市" : area === "中札内" || area === "更別" ? "村" : "町"}
              </option>
            ))}
          </select>
        </label>

        <details className={styles.filterDisclosure} ref={filterDisclosure}>
          <summary className={styles.filterSummary}>
            <AosagiText>絞り込み</AosagiText>
            {filter.flags.length > 0 && <span className={styles.activeCount}>{filter.flags.length}件選択中</span>}
          </summary>
          <fieldset className={styles.filters}>
            <legend className={styles.visuallyHidden}>こだわり条件</legend>
            <div className={styles.chips}>
              {FLAG_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={styles.chip}
                  aria-pressed={filter.flags.includes(option.key)}
                  onClick={() => toggleFlag(option.key)}
                >
                  <AosagiText>{option.label}</AosagiText>
                </button>
              ))}
              {hasFilters && (
                <button type="button" className={styles.reset} onClick={resetAll}>
                  <AosagiText>条件をクリア</AosagiText>
                </button>
              )}
            </div>
          </fieldset>
        </details>

        <div className={styles.resultsBar}>
          <h2 className={styles.resultCount}>
            <span className={styles.visuallyHidden}>検索結果 </span>
            <span role={floating ? undefined : "status"}>{results.length}件</span>
          </h2>
          <div className={styles.resultActions}>
            <select
              className={styles.sortSelect}
              value={filter.sort}
              onChange={(e) => onChangeFilter({ ...filter, sort: e.target.value as SortKey })}
              aria-label="並び替え"
            >
              <option value="default">標準順</option>
              <option value="toromi">とろみ度順</option>
              <option value="sauna">サウナ本気度順</option>
              <option value="mania">地元マニア度順</option>
            </select>
            {results.length > 0 && (
              <button
                type="button"
                className={styles.aiPick}
                disabled={isSuggesting || dayUseCount === 0}
                aria-busy={isSuggesting}
                aria-label={isSuggesting ? undefined : `日帰り入浴 ${dayUseCount}件からAIで選ぶ`}
                onClick={onAskAiFromFiltered}
              >
                {isSuggesting && <OnsenLoader size="sm" />}
                <AosagiText>{isSuggesting ? "選定中…" : "AIで選ぶ"}</AosagiText>
              </button>
            )}
          </div>
        </div>

        {floating ? (
          onShowResults && (
            <button
              type="button"
              className={styles.showResults}
              onClick={() => {
                closeSearch();
                onShowResults();
              }}
            >
              <AosagiText>一覧を見る</AosagiText>
            </button>
          )
        ) : (
          <FacilityRows
            className={styles.results}
            results={results}
            selectedId={selectedId}
            onSelectOnsen={onSelectOnsen}
          />
        )}
      </div>
    </div>
  );
}
