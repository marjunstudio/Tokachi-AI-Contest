import { TOKACHI_ONSEN_DATA } from "../data/onsenData";
import type { Onsen } from "../types/onsen";

// Aさん担当: 温泉データ取得・更新の Repository 層
// 今は静的JSON（onsenData.ts）を返している。
// あとから DB / API（Supabase, Firebase, 自前API 等）に切り替える際は、
// このファイルの中身だけを差し替えれば UI 側の変更は不要。

export async function fetchOnsenList(): Promise<Onsen[]> {
  // TODO(DB移行時):
  // const res = await fetch("/api/onsen");
  // if (!res.ok) throw new Error("温泉データの取得に失敗しました");
  // return (await res.json()) as Onsen[];
  return TOKACHI_ONSEN_DATA;
}
