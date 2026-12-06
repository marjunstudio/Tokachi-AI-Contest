import { TOKACHI_ONSEN_DATA } from "../data/onsenData";
import {
  TOKACHI_AREAS,
  type Admission,
  type AreaName,
  type BathAccess,
  type Onsen
} from "../types/onsen";
import { supabase } from "./supabaseClient";

// Aさん担当: 温泉データ取得の Repository 層
// 環境変数（VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY）が設定されていれば Supabase から取得し、
// 未設定または取得失敗時はローカル静的データ（onsenData.ts）へフォールバックする。

interface OnsenRow {
  slug: string;
  name: string;
  short_name: string;
  sub_area: string;
  admission: Admission;
  hours: string;
  hours_source_url: string | null;
  latitude: number | string;
  longitude: number | string;
  access: BathAccess;
  source_url: string;
  map_query: string;
  toromi: number | null;
  temp: number | null;
  sauna: number | null;
  mania: number | null;
  is_morning: boolean;
  is_late_night: boolean;
  is_family_bath: boolean;
  tags: string[] | null;
  keywords: string[] | null;
  routine: string[] | null;
  maniac_fact: string | null;
  after_combo: string | null;
  area: { name: string } | { name: string }[] | null;
}

const VALID_AREAS: ReadonlySet<string> = new Set<AreaName>(TOKACHI_AREAS);

function resolveAreaName(area: OnsenRow["area"]): AreaName {
  const name = Array.isArray(area) ? area[0]?.name : area?.name;
  if (name && VALID_AREAS.has(name)) {
    return name as AreaName;
  }
  return "帯広";
}

function mapRowToOnsen(row: OnsenRow): Onsen {
  const hasMeters =
    row.toromi != null &&
    row.temp != null &&
    row.sauna != null &&
    row.mania != null;

  return {
    id: row.slug,
    name: row.name,
    shortName: row.short_name,
    area: resolveAreaName(row.area),
    subArea: row.sub_area,
    admission: row.admission,
    hours: row.hours,
    ...(row.hours_source_url ? { hoursSourceUrl: row.hours_source_url } : {}),
    coords: {
      lat: Number(row.latitude),
      lng: Number(row.longitude)
    },
    access: row.access,
    sourceUrl: row.source_url,
    mapQuery: row.map_query,
    ...(hasMeters
      ? {
          meters: {
            toromi: row.toromi as number,
            temp: row.temp as number,
            sauna: row.sauna as number,
            mania: row.mania as number
          }
        }
      : {}),
    flags: {
      morning: row.is_morning,
      lateNight: row.is_late_night,
      familyBath: row.is_family_bath
    },
    tags: row.tags ?? [],
    keywords: row.keywords ?? [],
    maniacFact: row.maniac_fact ?? "",
    routine: row.routine ?? [],
    afterCombo: row.after_combo ?? ""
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
        "admission",
        "hours",
        "hours_source_url",
        "latitude",
        "longitude",
        "access",
        "source_url",
        "map_query",
        "toromi",
        "temp",
        "sauna",
        "mania",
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
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) {
    console.warn("Supabase からの温泉データ取得に失敗したため静的データを使用します:", error);
    return TOKACHI_ONSEN_DATA;
  }

  return (data as unknown as OnsenRow[]).map(mapRowToOnsen);
}
