import type { PersonaExpression } from "../../server/personaCatalog";

export const TOKACHI_AREAS = [
  "帯広", "音更", "士幌", "上士幌", "鹿追", "新得", "清水", "芽室",
  "中札内", "更別", "大樹", "広尾", "幕別", "池田", "豊頃", "本別",
  "足寄", "陸別", "浦幌"
] as const;

export type AreaName = (typeof TOKACHI_AREAS)[number];

export interface LatLng {
  lat: number;
  lng: number;
}

export type BathAccess = "日帰り入浴" | "宿泊者向け" | "季節営業" | "足湯" | "利用条件は要確認";

interface AdmissionRate {
  yen: number;
  condition?: string;
}

type AdmissionTerms =
  | ({ kind: "fee"; alternatives?: AdmissionRate[]; label?: "入場シーズンパス"; needsConfirmation?: boolean } & AdmissionRate)
  | { kind: "free" | "stay" | "unknown" };

export type Admission = AdmissionTerms & {
  sourceUrl: string;
  note?: string;
};

export type SortKey = "default" | "toromi" | "sauna" | "mania";

export type FilterFlagKey =
  | "budget500"
  | "richToromi"
  | "strongSauna"
  | "morning"
  | "lateNight"
  | "familyBath";

export interface OnsenMeters {
  toromi: number; // 1-5
  temp: number;   // 1-5
  sauna: number;  // 1-5
  mania: number;  // 1-5
}

export interface OnsenFlags {
  morning: boolean;
  lateNight: boolean;
  familyBath: boolean;
  /** 泊まれる施設か（日帰り入浴もできるホテルを含む）。データに無いときは省略 */
  lodging?: boolean;
}

export interface Onsen {
  id: string;
  name: string;
  shortName: string;
  area: AreaName;
  subArea: string;
  admission: Admission;
  hours: string;
  hoursSourceUrl?: string;
  coords: LatLng;
  access: BathAccess;
  sourceUrl: string;
  mapQuery: string;
  meters?: OnsenMeters;
  flags: OnsenFlags;
  tags: string[];
  keywords: string[];
  maniacFact: string;
  routine: string[];
  afterCombo: string;
}

export interface SearchFilterState {
  keyword: string;
  area: "すべて" | AreaName;
  flags: FilterFlagKey[];
  sort: SortKey;
}

export interface AiSuggestionResult {
  primaryId: string;
  matchScore: number;
  runnerUps: Array<{ id: string; score: number }>;
  reason: string;
  routine: string[];
  afterCombo: string;
  queryUsed: string;
  /**
   * 理由文を話すときのキャラの表情（AI が選ぶ）。画像は personaImageUrl(ペルソナ, expression) で出せる。
   * 省略されることもあるので、無いときは "smile" などで出す。考えている間の "thinking" は画面側で出す
   */
  expression?: PersonaExpression;
  /** "ai" は AI の答え、"local" は AI が使えず簡易版（キーワードで点数をつける方法）に戻った答え */
  source?: "ai" | "local";
}
