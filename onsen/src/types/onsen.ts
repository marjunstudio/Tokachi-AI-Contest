export type AreaName = "帯広" | "音更" | "幕別";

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
  budget500: boolean;
  morning: boolean;
  lateNight: boolean;
  familyBath: boolean;
}

export interface Onsen {
  id: string;
  name: string;
  shortName: string;
  area: AreaName;
  subArea: string;
  price: string;
  priceValue: number;
  hours: string;
  spring: string;
  coords: { x: number; y: number };
  mapQuery: string;
  meters: OnsenMeters;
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
}
