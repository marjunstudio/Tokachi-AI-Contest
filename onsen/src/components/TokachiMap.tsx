import type { Onsen } from "../types/onsen";
import styles from "./TokachiMap.module.css";

// Cさん担当: 十勝エリアマップ＆施設ピン表示
interface TokachiMapProps {
  allOnsen: Onsen[];
  highlightedIds: Set<string>;
  selectedId: string;
  runnerUpIds: string[];
  onSelectOnsen: (id: string) => void;
}

export function TokachiMap({
  allOnsen,
  highlightedIds,
  selectedId,
  runnerUpIds,
  onSelectOnsen
}: TokachiMapProps) {
  return (
    <section className={styles.card}>
      <div className={styles.stage}>
        <svg
          className={styles.svg}
          viewBox="0 0 800 420"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#e7e4dc"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="800" height="420" fill="url(#grid)" />
          {/* 十勝川 */}
          <path
            d="M 0 175 Q 210 160 400 180 T 800 128"
            fill="none"
            stroke="#cfe3ee"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* 札内川 */}
          <path
            d="M 520 420 Q 515 300 555 172"
            fill="none"
            stroke="#d8e8f1"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* 音更川 */}
          <path
            d="M 430 0 Q 435 85 450 175"
            fill="none"
            stroke="#dcebf3"
            strokeWidth="5"
          />
          <text x="365" y="64" fill="#9c978c" fontSize="15" fontWeight="700" letterSpacing="4">
            音更・木野
          </text>
          <text x="580" y="84" fill="#9c978c" fontSize="13" fontWeight="700" letterSpacing="2">
            十勝川温泉
          </text>
          <text x="295" y="242" fill="#9c978c" fontSize="18" fontWeight="700" letterSpacing="6">
            帯広市街
          </text>
          <text x="600" y="324" fill="#9c978c" fontSize="15" fontWeight="700" letterSpacing="3">
            幕別・高台
          </text>
        </svg>

        <div className={styles.pins}>
          {allOnsen.map((o) => {
            const isSelected = o.id === selectedId;
            const isRunnerUp = !isSelected && runnerUpIds.includes(o.id);
            const isDimmed = !isSelected && !highlightedIds.has(o.id);

            return (
              <button
                key={o.id}
                type="button"
                className={[
                  styles.pin,
                  isSelected ? styles.pinSelected : "",
                  isRunnerUp ? styles.pinRunnerUp : "",
                  isDimmed ? styles.pinDimmed : ""
                ].join(" ")}
                style={{ left: `${o.coords.x}%`, top: `${o.coords.y}%` }}
                onClick={() => onSelectOnsen(o.id)}
                aria-label={`${o.name}（${o.area}）を選択`}
              >
                <span className={styles.dot} />
                <span className={styles.label}>{o.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
