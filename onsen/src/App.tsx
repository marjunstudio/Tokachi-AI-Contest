import { useEffect, useMemo, useState } from "react";
import { AiConsultPanel } from "./components/AiConsultPanel";
import { Header } from "./components/Header";
import { OnsenDetail } from "./components/OnsenDetail";
import { SearchPanel } from "./components/SearchPanel";
import { TokachiMap } from "./components/TokachiMap";
import { fetchOnsenList, submitOnsenReport } from "./lib/onsenRepository";
import { filterAndSortOnsen, suggestOnsen } from "./lib/suggestOnsen";
import { WEATHER_PRESETS } from "./lib/weather";
import type {
  AiSuggestionResult,
  Onsen,
  OnsenReportCounts,
  ReportKey,
  SearchFilterState,
  WeatherMode
} from "./types/onsen";
import styles from "./App.module.css";

type LeftTab = "search" | "ai";

function createInitialReports(list: Onsen[]): Record<string, OnsenReportCounts> {
  const map: Record<string, OnsenReportCounts> = {};
  for (const o of list) {
    map[o.id] = { ...o.baseReports };
  }
  return map;
}

export default function App() {
  const [onsenList, setOnsenList] = useState<Onsen[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<LeftTab>("search");
  const [weatherMode, setWeatherMode] = useState<WeatherMode>("cold");
  const [filter, setFilter] = useState<SearchFilterState>({
    keyword: "",
    area: "すべて",
    flags: [],
    sort: "default"
  });

  const [aiQuery, setAiQuery] = useState("");
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiResult, setAiResult] = useState<AiSuggestionResult | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");

  const [reports, setReports] = useState<Record<string, OnsenReportCounts>>({});
  const [votedKeys, setVotedKeys] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    fetchOnsenList()
      .then((data) => {
        if (!active) return;
        setOnsenList(data);
        setReports(createInitialReports(data));
        if (data.length > 0) {
          setSelectedId((prev) => prev || data[0].id);
        }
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

  const weather = WEATHER_PRESETS[weatherMode];

  const filteredOnsen = useMemo(
    () => filterAndSortOnsen(onsenList, filter),
    [onsenList, filter]
  );

  const highlightedIds = useMemo(
    () => new Set(filteredOnsen.map((o) => o.id)),
    [filteredOnsen]
  );

  const selectedOnsen = useMemo(
    () => onsenList.find((o) => o.id === selectedId) ?? onsenList[0] ?? null,
    [onsenList, selectedId]
  );

  async function runAiSuggestion(queryText: string, candidates = onsenList) {
    if (candidates.length === 0) return;
    setIsSuggesting(true);
    try {
      const result = await suggestOnsen({
        query: queryText,
        candidates,
        weather
      });
      setAiResult(result);
      setSelectedId(result.primaryId);
    } finally {
      setIsSuggesting(false);
    }
  }

  function handleSelectOnsen(id: string) {
    setSelectedId(id);
  }

  function handleVoteReport(onsenId: string, key: ReportKey) {
    const voteKey = `${onsenId}:${key}`;
    if (votedKeys.has(voteKey)) return;

    setVotedKeys((prev) => new Set(prev).add(voteKey));
    setReports((prev) => ({
      ...prev,
      [onsenId]: {
        ...prev[onsenId],
        [key]: (prev[onsenId]?.[key] ?? 0) + 1
      }
    }));

    submitOnsenReport(onsenId, key).catch(() => {
      // API失敗時は楽観的更新をロールバック
      setVotedKeys((prev) => {
        const next = new Set(prev);
        next.delete(voteKey);
        return next;
      });
      setReports((prev) => ({
        ...prev,
        [onsenId]: {
          ...prev[onsenId],
          [key]: Math.max(0, (prev[onsenId]?.[key] ?? 1) - 1)
        }
      }));
    });
  }

  const runnerUpIds =
    aiResult && aiResult.primaryId === selectedId
      ? aiResult.runnerUps.map((r) => r.id)
      : [];

  return (
    <div className={styles.page}>
      <Header weather={weather} onChangeWeather={setWeatherMode} />

      {isLoading ? (
        <main className={styles.statusBox}>読み込み中…</main>
      ) : loadError ? (
        <main className={styles.statusBox}>{loadError}</main>
      ) : (
        <main className={styles.main}>
          <section className={styles.leftPanel}>
            <div className={styles.tabs} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "search"}
                className={`${styles.tab} ${activeTab === "search" ? styles.tabActive : ""}`}
                onClick={() => setActiveTab("search")}
              >
                条件でさがす
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "ai"}
                className={`${styles.tab} ${activeTab === "ai" ? styles.tabActive : ""}`}
                onClick={() => setActiveTab("ai")}
              >
                AIに相談
              </button>
            </div>

            <div className={styles.tabBody}>
              {activeTab === "search" ? (
                <SearchPanel
                  filter={filter}
                  results={filteredOnsen}
                  selectedId={selectedId}
                  isSuggesting={isSuggesting}
                  onChangeFilter={setFilter}
                  onSelectOnsen={handleSelectOnsen}
                  onAskAiFromFiltered={() => runAiSuggestion("", filteredOnsen)}
                />
              ) : (
                <AiConsultPanel
                  query={aiQuery}
                  isSuggesting={isSuggesting}
                  onChangeQuery={setAiQuery}
                  onSubmit={(text) => runAiSuggestion(text, onsenList)}
                />
              )}
            </div>
          </section>

          <div className={styles.rightCol}>
            <TokachiMap
              allOnsen={onsenList}
              highlightedIds={
                activeTab === "search"
                  ? highlightedIds
                  : new Set(onsenList.map((o) => o.id))
              }
              selectedId={selectedId}
              runnerUpIds={runnerUpIds}
              onSelectOnsen={handleSelectOnsen}
            />

            {selectedOnsen && reports[selectedOnsen.id] && (
              <OnsenDetail
                onsen={selectedOnsen}
                allOnsen={onsenList}
                aiResult={aiResult}
                reports={reports[selectedOnsen.id]}
                votedKeys={votedKeys}
                onVoteReport={handleVoteReport}
                onSelectOnsen={handleSelectOnsen}
              />
            )}
          </div>
        </main>
      )}
    </div>
  );
}
