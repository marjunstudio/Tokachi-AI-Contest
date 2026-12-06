import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type TouchEvent, type WheelEvent } from "react";
import { AiConsultPanel } from "./components/AiConsultPanel";
import { AosagiEnabled, AosagiText } from "./components/AosagiText";
import { DesktopAiChat } from "./components/DesktopAiChat";
import { FacilityActions } from "./components/FacilityActions";
import { FacilityList } from "./components/FacilityList";
import { FONT_CHOICES, Header, type FontChoice } from "./components/Header";
import { OnsenDetail } from "./components/OnsenDetail";
import { OnsenLoader } from "./components/OnsenLoader";
import { SearchPanel } from "./components/SearchPanel";
import { TokachiMap } from "./components/TokachiMap";
import { fetchOnsenList } from "./lib/onsenRepository";
import { filterAndSortOnsen, suggestOnsen } from "./lib/suggestOnsen";
import type {
  AiSuggestionResult,
  Onsen,
  SearchFilterState
} from "./types/onsen";
import styles from "./App.module.css";

// Keep this viewport query aligned with the desktop styles in the CSS modules.
const DESKTOP_VIEW = "(min-width: 961px) and (min-height: 520px)";
const FONT_STORAGE_KEY = "onsen-font";
const DEFAULT_FONT: FontChoice = "klee-one";
const SHEET_SWIPE_THRESHOLD = 24;
const SHEET_DRAG_THRESHOLD = 6;

function readFont(): FontChoice {
  try {
    const saved = localStorage.getItem(FONT_STORAGE_KEY);
    return FONT_CHOICES.find(({ id }) => id === saved)?.id ?? DEFAULT_FONT;
  } catch {
    return DEFAULT_FONT;
  }
}

const INITIAL_FILTER: SearchFilterState = { keyword: "", area: "すべて", flags: [], sort: "default" };

export default function App() {
  const [onsenList, setOnsenList] = useState<Onsen[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_VIEW).matches);
  const [font, setFont] = useState(readFont);

  const [isMobileAiOpen, setIsMobileAiOpen] = useState(false);
  const [isMobileSheetExpanded, setIsMobileSheetExpanded] = useState(false);
  const [isMobileSheetCompact, setIsMobileSheetCompact] = useState(false);
  const sheetPointer = useRef<{ id: number; startY: number; height: number; dragged: boolean }>();
  const suppressSheetClick = useRef(false);
  const sheetPull = useRef<{ id: number; startX: number; startY: number }>();
  const [filter, setFilter] = useState(INITIAL_FILTER);

  const [aiQuery, setAiQuery] = useState("");
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiResult, setAiResult] = useState<AiSuggestionResult | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");
  const page = useRef<HTMLDivElement>(null);
  const listPane = useRef<HTMLElement>(null);
  const listScrollTop = useRef(0);
  const detailPane = useRef<HTMLElement>(null);
  const detailCard = useRef<HTMLElement>(null);
  const pendingSuggestion = useRef(false);

  function changeFont(choice: FontChoice) {
    setFont(choice);
    try {
      localStorage.setItem(FONT_STORAGE_KEY, choice);
    } catch {
      // The selected font still applies when browser storage is unavailable.
    }
  }

  useEffect(() => {
    const viewport = window.matchMedia(DESKTOP_VIEW);
    function updateViewport() {
      setIsDesktop(viewport.matches);
    }

    updateViewport();
    viewport.addEventListener("change", updateViewport);
    return () => viewport.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    let active = true;
    fetchOnsenList()
      .then((data) => {
        if (!active) return;
        setOnsenList(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : "データの読み込みに失敗しました");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredOnsen = useMemo(
    () => filterAndSortOnsen(onsenList, filter),
    [onsenList, filter]
  );

  const highlightedIds = useMemo(
    () => new Set(filteredOnsen.map((o) => o.id)),
    [filteredOnsen]
  );

  const selectedOnsen = useMemo(
    () => onsenList.find((o) => o.id === selectedId),
    [onsenList, selectedId]
  );
  const mobileMap = !isDesktop && !isLoading && !loadError;
  const showSelectedDetail = Boolean(selectedOnsen);
  const showCompactDetail = mobileMap && showSelectedDetail && isMobileSheetCompact;
  const showCompactList = mobileMap && !isMobileSheetExpanded && !showSelectedDetail && isMobileSheetCompact;
  const showCompactSheet = showCompactList || showCompactDetail;
  const canCompactSheet = mobileMap && !showCompactSheet && (showSelectedDetail || !isMobileSheetExpanded);

  useLayoutEffect(() => {
    const root = page.current;
    const card = detailCard.current;
    if (!showCompactDetail || !root || !card) return;

    const heightProperty = "--mobile-detail-compact-height";
    const measure = () => {
      root.style.setProperty(heightProperty, `${Math.ceil(card.getBoundingClientRect().height) + 2}px`);
    };
    measure();
    if (detailPane.current) detailPane.current.scrollTop = 0;
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    return () => {
      observer.disconnect();
      root.style.removeProperty(heightProperty);
    };
  }, [showCompactDetail]);

  async function runAiSuggestion(queryText: string, candidates = onsenList): Promise<AiSuggestionResult | null> {
    if (pendingSuggestion.current) return null;
    const dayUseCandidates = candidates.filter((onsen) => onsen.access === "日帰り入浴");
    if (dayUseCandidates.length === 0) return null;
    pendingSuggestion.current = true;
    setIsSuggesting(true);
    try {
      return await suggestOnsen({
        query: queryText,
        candidates: dayUseCandidates
      });
    } finally {
      pendingSuggestion.current = false;
      setIsSuggesting(false);
    }
  }

  async function showSuggestion(query: string, candidates = onsenList) {
    const result = await runAiSuggestion(query, candidates);
    if (!result) return;

    setAiResult(result);
    setIsMobileAiOpen(false);
    revealOnsen(result.primaryId);
    if (!isDesktop) focusDetail();
  }

  function showChatRecommendation(result: AiSuggestionResult) {
    if (!highlightedIds.has(result.primaryId)) setFilter(INITIAL_FILTER);
    setAiResult(result);
    revealOnsen(result.primaryId);
  }

  function handleChangeFilter(next: SearchFilterState) {
    setFilter(next);
    setIsMobileSheetCompact(false);
    setSelectedId("");
    listScrollTop.current = 0;
    window.requestAnimationFrame(() => listPane.current?.scrollTo({ top: 0 }));
  }

  function revealOnsen(id: string) {
    if (listPane.current && !selectedId) listScrollTop.current = listPane.current.scrollTop;
    setIsMobileAiOpen(false);
    setIsMobileSheetCompact(false);
    setSelectedId(id);
    detailPane.current?.scrollTo({ top: 0 });
  }

  function startSheetSwipe(event: PointerEvent<HTMLButtonElement>) {
    const pane = event.currentTarget.closest("aside");
    if (!pane || !event.isPrimary || event.button !== 0) return;
    suppressSheetClick.current = false;
    sheetPointer.current = {
      id: event.pointerId,
      startY: event.clientY,
      height: pane.getBoundingClientRect().height,
      dragged: false
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveSheetSwipe(event: PointerEvent<HTMLButtonElement>) {
    const pointer = sheetPointer.current;
    const root = page.current;
    if (!root || pointer?.id !== event.pointerId) return;

    const distance = event.clientY - pointer.startY;
    if (!pointer.dragged && Math.abs(distance) < SHEET_DRAG_THRESHOLD) return;
    pointer.dragged = true;
    root.dataset.sheetDragging = "true";
    root.style.setProperty("--mobile-sheet-drag-height", `${pointer.height - distance}px`);
  }

  function clearSheetSwipe(pointerId: number) {
    const pointer = sheetPointer.current;
    if (pointer?.id !== pointerId) return;
    const root = page.current;
    if (root) {
      delete root.dataset.sheetDragging;
      root.style.removeProperty("--mobile-sheet-drag-height");
    }
    sheetPointer.current = undefined;
    return pointer;
  }

  function restoreCompactSheet() {
    setIsMobileSheetCompact(false);
    if (showCompactDetail) detailCard.current?.focus({ preventScroll: true });
  }

  function finishSheetSwipe(event: PointerEvent<HTMLButtonElement>) {
    const pointer = clearSheetSwipe(event.pointerId);
    if (!pointer) return;

    const distance = event.clientY - pointer.startY;
    suppressSheetClick.current = pointer.dragged || Math.abs(distance) >= SHEET_SWIPE_THRESHOLD;
    if (Math.abs(distance) < SHEET_SWIPE_THRESHOLD) return;

    if (showCompactSheet) {
      if (distance < 0) restoreCompactSheet();
      return;
    }
    setIsMobileSheetExpanded(distance < 0);
  }

  function startSheetPull(event: TouchEvent<HTMLElement>) {
    sheetPull.current = undefined;
    if ((event.target as Element).closest(`.${styles.sheetHandle}`)) return;
    if (!isMobileSheetExpanded || showCompactSheet || event.currentTarget.scrollTop > 1 || event.touches.length !== 1) return;

    const touch = event.touches[0];
    sheetPull.current = { id: touch.identifier, startX: touch.clientX, startY: touch.clientY };
  }

  function finishSheetPull(event: TouchEvent<HTMLElement>) {
    const pull = sheetPull.current;
    sheetPull.current = undefined;
    if (!pull || event.touches.length !== 0 || event.currentTarget.scrollTop > 1) return;

    const touch = event.changedTouches[0];
    if (touch?.identifier !== pull.id) return;
    const distance = touch.clientY - pull.startY;
    if (distance >= SHEET_SWIPE_THRESHOLD && distance > Math.abs(touch.clientX - pull.startX)) {
      setIsMobileSheetExpanded(false);
    }
  }

  function handleSheetWheel(event: WheelEvent<HTMLElement>) {
    if (
      isMobileSheetExpanded && !showCompactSheet && event.currentTarget.scrollTop <= 1 &&
      !event.ctrlKey && !event.metaKey && -event.deltaY > Math.abs(event.deltaX)
    ) {
      setIsMobileSheetExpanded(false);
    }
  }

  function focusDetail() {
    window.requestAnimationFrame(() => {
      detailPane.current?.scrollTo({ top: 0 });
      detailCard.current?.focus({ preventScroll: true });
    });
  }

  function handleSearchSelection(id: string) {
    revealOnsen(id);
    focusDetail();
  }

  function showFacilityList(focusId?: string) {
    setSelectedId("");
    setIsMobileSheetCompact(false);
    window.requestAnimationFrame(() => {
      const pane = listPane.current;
      if (!pane) return;

      if (selectedId) pane.scrollTop = listScrollTop.current;
      const row = focusId && pane.querySelector<HTMLButtonElement>(`[data-onsen-id="${CSS.escape(focusId)}"]`);
      const target = row || pane.querySelector<HTMLElement>("#onsen-list-heading");
      target?.focus();
    });
  }

  function renderSheetHandle(label: string) {
    return (
      <button
        type="button"
        className={styles.sheetHandle}
        aria-label={label}
        aria-expanded={!showCompactSheet && isMobileSheetExpanded}
        onPointerDown={startSheetSwipe}
        onPointerMove={moveSheetSwipe}
        onPointerUp={finishSheetSwipe}
        onPointerCancel={(event) => { clearSheetSwipe(event.pointerId); }}
        onLostPointerCapture={(event) => { clearSheetSwipe(event.pointerId); }}
        onClick={(event) => {
          if (event.detail === 0 || !suppressSheetClick.current) {
            if (showCompactSheet) restoreCompactSheet();
            else setIsMobileSheetExpanded((expanded) => !expanded);
          }
          suppressSheetClick.current = false;
        }}
      />
    );
  }

  const runnerUpIds =
    aiResult && aiResult.primaryId === selectedId
      ? aiResult.runnerUps.map((r) => r.id)
      : [];

  const mobileSheetGestures = mobileMap ? {
    onTouchStart: startSheetPull,
    onTouchEnd: finishSheetPull,
    onTouchCancel: () => { sheetPull.current = undefined; },
    onWheel: handleSheetWheel
  } : {};

  return (
    <div
      ref={page}
      className={styles.page}
      data-font={font}
      data-desktop={isDesktop && !isLoading && !loadError}
      data-mobile-map={mobileMap || undefined}
      data-sheet-expanded={(mobileMap && isMobileSheetExpanded) || undefined}
      data-list-compact={showCompactList || undefined}
      data-detail-compact={showCompactDetail || undefined}
      data-detail-open={showSelectedDetail || undefined}
      id="top"
    >
      <AosagiEnabled.Provider value={font === "aosagi"}>
      <div className={styles.appHeader}>
        <Header
          compact={!isLoading && !loadError}
          font={font}
          onChangeFont={changeFont}
        />
      </div>

      {isLoading ? (
        <main className={styles.statusBox}>
          <OnsenLoader size="lg" label="読み込み中…" />
        </main>
      ) : loadError ? (
        <main className={styles.statusBox}>{loadError}</main>
      ) : (
        <main className={styles.main}>
          <h1 className={styles.visuallyHidden}>十勝の温泉を探す</h1>

          <section className={styles.searchPane} id="onsen-search" aria-label="温泉検索">
            {!isDesktop && (
              <button
                type="button"
                className={styles.mobileAiToggle}
                aria-expanded={isMobileAiOpen}
                aria-controls="onsen-mobile-ai"
                onClick={() => setIsMobileAiOpen((open) => !open)}
              >
                <AosagiText>{isMobileAiOpen ? "検索に戻る" : "AIに相談"}</AosagiText>
              </button>
            )}
            <div className={styles.tabBody} hidden={!isDesktop && isMobileAiOpen}>
              <SearchPanel
                compact
                filter={filter}
                results={filteredOnsen}
                selectedId={selectedId}
                isSuggesting={isSuggesting}
                onChangeFilter={handleChangeFilter}
                onSelectOnsen={handleSearchSelection}
                onShowResults={() => showFacilityList()}
                onAskAiFromFiltered={() => showSuggestion("", filteredOnsen)}
              />
            </div>
            {!isDesktop && (
              <div className={styles.mobileAiPanel} id="onsen-mobile-ai" hidden={!isMobileAiOpen}>
                <AiConsultPanel
                  query={aiQuery}
                  isSuggesting={isSuggesting}
                  onChangeQuery={setAiQuery}
                  onSubmit={showSuggestion}
                />
              </div>
            )}
          </section>

          <aside
            {...mobileSheetGestures}
            className={`${styles.facilityPane} ${styles.listPane}`}
            aria-labelledby="onsen-list-heading"
            ref={listPane}
            hidden={showSelectedDetail}
          >
            <FacilityList
              results={filteredOnsen}
              selectedId={selectedId}
              onSelectOnsen={handleSearchSelection}
              compact={showCompactList}
              resizeHandle={mobileMap && renderSheetHandle(
                showCompactList ? "温泉一覧の高さを戻す" : isMobileSheetExpanded ? "温泉一覧を縮小" : "温泉一覧を拡大"
              )}
            />
          </aside>

          <div className={styles.mapPane} id="onsen-map">
            <TokachiMap
              immersive
              mobile={mobileMap}
              allOnsen={onsenList}
              highlightedIds={highlightedIds}
              selectedId={selectedId}
              runnerUpIds={runnerUpIds}
              onSelectOnsen={isDesktop ? revealOnsen : handleSearchSelection}
              onMapExplore={canCompactSheet ? () => {
                if (!sheetPointer.current) setIsMobileSheetCompact(true);
              } : undefined}
            />
          </div>

          {selectedOnsen && (
            <div className={styles.detailToolbar}>
              <button
                type="button"
                className={styles.detailBack}
                aria-label="一覧に戻る"
                title="一覧に戻る"
                onClick={() => showFacilityList(selectedId)}
              >
                <span aria-hidden="true">←</span>
              </button>
              <FacilityActions onsen={selectedOnsen} />
            </div>
          )}

          {selectedOnsen && (
            <aside
              {...mobileSheetGestures}
              className={`${styles.facilityPane} ${styles.detailPane}`}
              aria-label="温泉施設の詳細"
              ref={detailPane}
              onKeyDown={(event) => {
                if (event.key === "Escape" && !event.defaultPrevented) {
                  event.preventDefault();
                  showFacilityList(selectedId);
                }
              }}
            >
              <OnsenDetail
                sectionRef={detailCard}
                onsen={selectedOnsen}
                allOnsen={onsenList}
                aiResult={aiResult}
                onSelectOnsen={handleSearchSelection}
                mobile={mobileMap}
                sheetExpanded={isMobileSheetExpanded}
                onSheetExpandedChange={setIsMobileSheetExpanded}
                resizeHandle={showCompactDetail ? renderSheetHandle("温泉の詳細を表示") : undefined}
              />
            </aside>
          )}

          {isDesktop && (
            <div className={styles.chatPane}>
              <DesktopAiChat
                onsenList={onsenList}
                isSuggesting={isSuggesting}
                onAsk={runAiSuggestion}
                onShowOnsen={showChatRecommendation}
              />
            </div>
          )}
        </main>
      )}
      </AosagiEnabled.Provider>
    </div>
  );
}
