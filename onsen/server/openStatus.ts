import { getOnsenOperatingStatus, getOperatingClock } from "../src/lib/onsenOperatingStatus.js";
import type { Onsen } from "../src/types/onsen";

// AI 提案で使う営業状況。営業しているかどうかの判定は、画面の一覧と同じ getOnsenOperatingStatus
// （曜日別・季節別・祝日・休館日・最終受付を考える）に任せ、ここでは AI に渡すための
// 「まもなく受付終了」と「次に開く時刻」だけを足す。判定の決まりを 2 か所に持たないため、自前で営業時間は読まない。

const STEP_MINUTES = 15;
/** 受付の終わりまで何分以内なら「まもなく受付終了」とするか（移動と入浴の時間が足りない） */
const CLOSING_SOON_MINUTES = 30;
/** 次に開く時刻を探す範囲 */
const LOOKAHEAD_HOURS = 48;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

export type OpenState = "open" | "closing_soon" | "closed" | "temporary" | "unknown";

export interface OpenStatus {
  state: OpenState;
  /** AI に渡す日本語の説明（例: 営業時間外（次は明日 6:00 から）） */
  label: string;
  /** 営業時間外のとき、次に開く時刻（ミリ秒）。見つからなければ無し */
  opensAt?: number;
}

function statusAt(onsen: Onsen, at: Date) {
  return getOnsenOperatingStatus(onsen, getOperatingClock(at));
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

/** 日本時間の「今日 14:00」「明日 6:00」「12月8日（月）10:00」のような言い方 */
function describeTime(target: Date, now: Date): string {
  const t = new Date(target.getTime() + JST_OFFSET_MS);
  const n = new Date(now.getTime() + JST_OFFSET_MS);
  const dayIndex = (d: Date) => Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86_400_000);
  const diff = dayIndex(t) - dayIndex(n);
  const time = `${t.getUTCHours()}:${String(t.getUTCMinutes()).padStart(2, "0")}`;
  if (diff === 0) return `今日 ${time}`;
  if (diff === 1) return `明日 ${time}`;
  return `${t.getUTCMonth() + 1}月${t.getUTCDate()}日（${WEEKDAYS[t.getUTCDay()]}）${time}`;
}

/** 今の日本時間の言い方（例: 12月6日（日）11:40） */
export function describeNow(now: Date): string {
  const n = new Date(now.getTime() + JST_OFFSET_MS);
  return `${n.getUTCMonth() + 1}月${n.getUTCDate()}日（${WEEKDAYS[n.getUTCDay()]}）${n.getUTCHours()}:${String(n.getUTCMinutes()).padStart(2, "0")}`;
}

export function openStatusFor(onsen: Onsen, now: Date): OpenStatus {
  const current = statusAt(onsen, now);

  if (current === "unknown") return { state: "unknown", label: "営業状況は要確認（お出かけ前にご確認ください）" };
  if (current === "temporary") return { state: "temporary", label: "休業中" };

  if (current === "open") {
    // 30 分以内に入れなくなるなら「まもなく受付終了」（画面の判定は最終受付で閉まる扱い）
    for (let m = STEP_MINUTES; m <= CLOSING_SOON_MINUTES; m += STEP_MINUTES) {
      if (statusAt(onsen, addMinutes(now, m)) !== "open") {
        return { state: "closing_soon", label: "まもなく受付終了（30分以内）" };
      }
    }
    return { state: "open", label: "営業中" };
  }

  // 閉まっているときは、次に開く時刻を 15 分きざみで探す（15 分単位に切り上げてから）
  const start = new Date(Math.ceil(now.getTime() / (STEP_MINUTES * 60_000)) * STEP_MINUTES * 60_000);
  for (let m = 0; m <= LOOKAHEAD_HOURS * 60; m += STEP_MINUTES) {
    const at = addMinutes(start, m);
    if (statusAt(onsen, at) === "open") {
      return { state: "closed", label: `営業時間外（次は${describeTime(at, now)}から）`, opensAt: at.getTime() };
    }
  }
  return { state: "closed", label: "営業時間外（次の営業日は要確認）" };
}
