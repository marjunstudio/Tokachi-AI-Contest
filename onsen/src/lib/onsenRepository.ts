import { TOKACHI_ONSEN_DATA } from "../data/onsenData";
import type { AreaName, Onsen } from "../types/onsen";
import { supabase } from "./supabaseClient";

// Aさん担当: 温泉データ取得・更新の Repository 層
// 環境変数（VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY）が設定されていれば Supabase から取得し、
// 未設定または取得失敗時はローカル静的データ（onsenData.ts）へフォールバックする。

interface OnsenRow {
  slug: string;
  name: string;
  short_name: string;
  sub_area: string;
  price_label: string;
  price_value: number;
  hours: string;
  spring: string;
  map_x: number | string;
  map_y: number | string;
  map_query: string;
  toromi: number;
  temp: number;
  sauna: number;
  mania: number;
  is_budget_500: boolean;
  is_morning: boolean;
  is_late_night: boolean;
  is_family_bath: boolean;
  tags: string[] | null;
  keywords: string[] | null;
  routine: string[] | null;
  maniac_fact: string;
  after_combo: string;
  area: { name: string } | { name: string }[] | null;
}

const VALID_AREAS: ReadonlySet<string> = new Set<AreaName>(["帯広", "音更", "幕別"]);

function resolveAreaName(area: OnsenRow["area"]): AreaName {
  const name = Array.isArray(area) ? area[0]?.name : area?.name;
  if (name && VALID_AREAS.has(name)) {
    return name as AreaName;
  }
  return "帯広";
}

function mapRowToOnsen(row: OnsenRow): Onsen {
  return {
    id: row.slug,
    name: row.name,
    shortName: row.short_name,
    area: resolveAreaName(row.area),
    subArea: row.sub_area,
    price: row.price_label,
    priceValue: row.price_value,
    hours: row.hours,
    spring: row.spring,
    coords: {
      x: Number(row.map_x),
      y: Number(row.map_y)
    },
    mapQuery: row.map_query,
    meters: {
      toromi: row.toromi,
      temp: row.temp,
      sauna: row.sauna,
      mania: row.mania
    },
    flags: {
      budget500: row.is_budget_500,
      morning: row.is_morning,
      lateNight: row.is_late_night,
      familyBath: row.is_family_bath
    },
    tags: row.tags ?? [],
    keywords: row.keywords ?? [],
    maniacFact: row.maniac_fact,
    routine: row.routine ?? [],
    afterCombo: row.after_combo
  };
}

export async function fetchOnsenList(): Promise<Onsen[]> {
  if (!supabase) {
    return TOKACHI_ONSEN_DATA;
  }

  const { data, error } = await supabase
    .from("onsens")
    .select(
      [
        "slug",
        "name",
        "short_name",
        "sub_area",
        "price_label",
        "price_value",
        "hours",
        "spring",
        "map_x",
        "map_y",
        "map_query",
        "toromi",
        "temp",
        "sauna",
        "mania",
        "is_budget_500",
        "is_morning",
        "is_late_night",
        "is_family_bath",
        "tags",
        "keywords",
        "routine",
        "maniac_fact",
        "after_combo",
        "area:areas(name)"
      ].join(", ")
    )
    .order("created_at", { ascending: true });

  if (error || !data || data.length === 0) {
    console.warn("Supabase からの温泉データ取得に失敗したため静的データを使用します:", error);
    return TOKACHI_ONSEN_DATA;
  }

  return (data as unknown as OnsenRow[]).map(mapRowToOnsen);
}
