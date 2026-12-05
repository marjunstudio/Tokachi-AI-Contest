import { WEATHER_PRESETS } from "../lib/weather";
import type { WeatherContext, WeatherMode } from "../types/onsen";
import styles from "./Header.module.css";

interface HeaderProps {
  weather: WeatherContext;
  onChangeWeather: (mode: WeatherMode) => void;
}

const MODES: WeatherMode[] = ["cold", "freeze", "snow"];

export function Header({ weather, onChangeWeather }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <h1 className={styles.title}>とかちモール温泉ナビ</h1>

        <div className={styles.weatherArea}>
          <span className={styles.weatherNow}>
            帯広・音更 <strong>{weather.temp}</strong>（{weather.desc}）
          </span>
          <div className={styles.modeGroup} role="group" aria-label="天気条件の切替">
            {MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                className={`${styles.modeBtn} ${weather.mode === mode ? styles.active : ""}`}
                onClick={() => onChangeWeather(mode)}
              >
                {WEATHER_PRESETS[mode].label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
