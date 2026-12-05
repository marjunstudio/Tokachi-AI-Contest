import type { WeatherContext, WeatherMode } from "../types/onsen";

// Aさん担当: 気象コンテキスト
// 本番では Open-Meteo API（無料・APIキー不要）で帯広の現在気温を自動取得する関数をここに追加する
export const WEATHER_PRESETS: Record<WeatherMode, WeatherContext> = {
  cold: {
    mode: "cold",
    label: "放射冷却 -7°C",
    temp: "-7.2°C",
    desc: "十勝晴れ・放射冷却",
    advice: "放射冷却で冷え込む夜は、保温力の高いモール泉で芯まで温まるのが合っています。"
  },
  freeze: {
    mode: "freeze",
    label: "極寒 -18°C",
    temp: "-18.4°C",
    desc: "極寒・しばれ注意",
    advice: "マイナス18℃の極寒の夜は湯冷めしやすいので、濃厚なとろみと熱めの源泉かけ流しを優先しました。"
  },
  snow: {
    mode: "snow",
    label: "ドカ雪の夜",
    temp: "-3.5°C",
    desc: "湿った雪・雪かき日和",
    advice: "雪かきで腰や肩に疲れが溜まる日は、気負わず立ち寄れて筋肉をほぐせる湯を選んでいます。"
  }
};
