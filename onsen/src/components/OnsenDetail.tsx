import type {
  AiSuggestionResult,
  Onsen,
  OnsenReportCounts,
  ReportKey
} from "../types/onsen";
import styles from "./OnsenDetail.module.css";

// Cさん担当: 施設詳細・AI提案ブロック・湯レポパネル
interface OnsenDetailProps {
  onsen: Onsen;
  allOnsen: Onsen[];
  aiResult: AiSuggestionResult | null;
  reports: OnsenReportCounts;
  votedKeys: Set<string>;
  onVoteReport: (onsenId: string, key: ReportKey) => void;
  onSelectOnsen: (id: string) => void;
}

const REPORT_ITEMS: Array<{ key: ReportKey; label: string }> = [
  { key: "torotoro", label: "お湯トロトロ" },
  { key: "quiet", label: "今すいてる" },
  { key: "coldWater", label: "水風呂キンキン" }
];

export function OnsenDetail({
  onsen,
  allOnsen,
  aiResult,
  reports,
  votedKeys,
  onVoteReport,
  onSelectOnsen
}: OnsenDetailProps) {
  const showAiBlock = aiResult !== null && aiResult.primaryId === onsen.id;
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(onsen.mapQuery)}`;

  const meters = [
    { label: "とろみ度", val: onsen.meters.toromi },
    { label: "湯温・熱さ", val: onsen.meters.temp },
    { label: "サウナ本気度", val: onsen.meters.sauna },
    { label: "地元マニア度", val: onsen.meters.mania }
  ];

  const runnerUpList =
    showAiBlock && aiResult
      ? aiResult.runnerUps
          .map((r) => ({
            score: r.score,
            onsen: allOnsen.find((o) => o.id === r.id)
          }))
          .filter((x): x is { score: number; onsen: Onsen } => Boolean(x.onsen))
      : [];

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <div>
          <h2 className={styles.name}>{onsen.name}</h2>
          <p className={styles.meta}>
            {onsen.area}・{onsen.subArea} ／ {onsen.price} ／ {onsen.hours}
          </p>
          <p className={styles.spring}>{onsen.spring}</p>
        </div>

        <div className={styles.headActions}>
          {showAiBlock && aiResult && (
            <span className={styles.matchBadge}>AI一致度 {aiResult.matchScore}%</span>
          )}
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.mapLink}
          >
            Googleマップで見る
          </a>
        </div>
      </div>

      <div className={styles.tags}>
        {onsen.tags.map((tag) => (
          <span key={tag} className={styles.tag}>
            {tag}
          </span>
        ))}
      </div>

      <div className={styles.meters}>
        {meters.map((m) => (
          <div key={m.label} className={styles.meter}>
            <div className={styles.meterTop}>
              <span>{m.label}</span>
              <strong>{m.val} / 5</strong>
            </div>
            <div className={styles.meterTrack}>
              <div className={styles.meterFill} style={{ width: `${m.val * 20}%` }} />
            </div>
          </div>
        ))}
      </div>

      {showAiBlock && aiResult && (
        <div className={styles.aiSection}>
          <div className={styles.block}>
            <h3 className={styles.sectionTitle}>AIのおすすめ理由</h3>
            <p className={styles.reason}>{aiResult.reason}</p>
          </div>

          <div className={styles.block}>
            <h3 className={styles.sectionTitle}>おすすめの入り方</h3>
            <ol className={styles.routine}>
              {aiResult.routine.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className={styles.block}>
            <h3 className={styles.sectionTitle}>湯上がりの立ち寄り候補</h3>
            <p className={styles.combo}>{aiResult.afterCombo}</p>
          </div>
        </div>
      )}

      <div className={styles.block}>
        <h3 className={styles.sectionTitle}>特徴メモ</h3>
        <p className={styles.fact}>{onsen.maniacFact}</p>
      </div>

      <div className={styles.repoRow}>
        <span className={styles.repoLabel}>今日の湯レポ</span>
        <div className={styles.repoBtns}>
          {REPORT_ITEMS.map((item) => {
            const key = `${onsen.id}:${item.key}`;
            const isVoted = votedKeys.has(key);
            return (
              <button
                key={item.key}
                type="button"
                className={`${styles.repoBtn} ${isVoted ? styles.repoVoted : ""}`}
                onClick={() => onVoteReport(onsen.id, item.key)}
              >
                {item.label} ({reports[item.key]})
              </button>
            );
          })}
        </div>
      </div>

      {runnerUpList.length > 0 && (
        <div className={styles.runnerUps}>
          <h3 className={styles.sectionTitle}>次点の候補</h3>
          <div className={styles.runnerUpGrid}>
            {runnerUpList.map(({ onsen: item, score }) => (
              <button
                key={item.id}
                type="button"
                className={styles.runnerUpBtn}
                onClick={() => onSelectOnsen(item.id)}
              >
                <div className={styles.runnerUpTop}>
                  <span>{item.name}</span>
                  <span className={styles.runnerUpScore}>{score}%</span>
                </div>
                <span className={styles.runnerUpSub}>
                  {item.area}・{item.subArea} ／ {item.price}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
