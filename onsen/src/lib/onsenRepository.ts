import { TOKACHI_ONSEN_DATA } from "../data/onsenData";
import type { Onsen } from "../types/onsen";
import {
  mapRowToOnsen,
  ONSEN_SELECT_COLUMNS,
  type OnsenRow
} from "./onsenMapper";
import { supabase } from "./supabaseClient";

// Aさん担当: 温泉データ取得の Repository 層
// 環境変数（VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY）が設定されていれば Supabase から取得し、
// 未設定または取得失敗時はローカル静的データ（onsenData.ts）へフォールバックする。

export async function fetchOnsenList(): Promise<Onsen[]> {
  if (!supabase) {
    return TOKACHI_ONSEN_DATA;
  }

  const { data, error } = await supabase
    .from("onsens")
    .select(ONSEN_SELECT_COLUMNS)
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) {
    console.warn("Supabase からの温泉データ取得に失敗したため静的データを使用します:", error);
    return TOKACHI_ONSEN_DATA;
  }

  return (data as unknown as OnsenRow[]).map(mapRowToOnsen);
}
