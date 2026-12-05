import { useEffect, useMemo, useState } from "react";
import { AiConsultPanel } from "./components/AiConsultPanel";
import { Header } from "./components/Header";
import { OnsenDetail } from "./components/OnsenDetail";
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

type LeftTab = "search" | "ai";

export default function App() {
  const [onsenList, setOnsenList] = useState<Onsen[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<LeftTab>("search");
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

  useEffect(() => {
    let active = true;
    fetchOnsenList()
      .then((data) => {
        if (!active) return;
        setOnsenList(data);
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
        candidates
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

  const runnerUpIds =
    aiResult && aiResult.primaryId === selectedId
      ? aiResult.runnerUps.map((r) => r.id)
      : [];

  return (
    <div className={styles.page}>
      <Header />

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

            {selectedOnsen && (
              <OnsenDetail
                onsen={selectedOnsen}
                allOnsen={onsenList}
                aiResult={aiResult}
                onSelectOnsen={handleSelectOnsen}
              />
            )}
          </div>
        </main>
      )}
    </div>
  );
}
