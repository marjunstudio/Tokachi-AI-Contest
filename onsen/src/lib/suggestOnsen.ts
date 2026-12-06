import { isBudgetAdmission } from "./admission";
import { getSpringQuality, normalizeOnsenSearch } from "./springQuality";
import type {
  AiSuggestionResult,
  LatLng,
  Onsen,
  SearchFilterState
} from "../types/onsen";
import { distanceKm, normalizeLocation } from "./distance";
import { isStayRequest } from "./stayRequest";
import {
  SUGGEST_LIMITS,
  type DialogueLine,
  type SuggestApiRequest,
  type SuggestApiResponse
} from "../../server/suggestApiTypes";
import { isAnswerExpression, isPersonaId, type PersonaId } from "../../server/personaCatalog";

export type { DialogueLine } from "../../server/suggestApiTypes";

/**
 * 対談の答え。ふつうの提案（AiSuggestionResult）に、2 人の会話 dialogue を足した形。
 * dialogue は AI が答えたときだけ付く（簡易版 source: "local" のときは無い）。
 * reason は 2 人の結論のまとめ、expression はまとめの表情。
 */
export type AiDialogueResult = AiSuggestionResult & { dialogue?: DialogueLine[] };

// Aさん担当: 検索フィルター＆並び替えロジック
export function filterAndSortOnsen(
  list: Onsen[],
  filter: SearchFilterState
): Onsen[] {
  const terms = normalizeOnsenSearch(filter.keyword).split(/[\s#]+/).filter(Boolean);

  const filtered = list.filter((o) => {
    if (filter.area !== "すべて" && o.area !== filter.area) return false;

    if (terms.length > 0) {
      const spring = getSpringQuality(o.id);
      const haystack = normalizeOnsenSearch([
        o.name,
        o.area,
        o.subArea,
        o.access,
        o.mapQuery,
        spring.name,
        ...spring.tags,
        o.maniacFact,
        ...o.tags,
        ...o.keywords
      ].join(" "));
      if (!terms.every((term) => haystack.includes(term))) return false;
    }

    for (const flag of filter.flags) {
      if (flag === "budget500" && !isBudgetAdmission(o.admission)) return false;
      if (flag === "richToromi" && (o.meters?.toromi ?? 0) < 4) return false;
      if (flag === "strongSauna" && (o.meters?.sauna ?? 0) < 4) return false;
      if (flag === "morning" && !o.flags.morning) return false;
      if (flag === "lateNight" && !o.flags.lateNight) return false;
      if (flag === "familyBath" && !o.flags.familyBath) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  if (filter.sort === "toromi") {
    sorted.sort((a, b) => (b.meters?.toromi ?? 0) - (a.meters?.toromi ?? 0) || (b.meters?.mania ?? 0) - (a.meters?.mania ?? 0));
  } else if (filter.sort === "sauna") {
    sorted.sort((a, b) => (b.meters?.sauna ?? 0) - (a.meters?.sauna ?? 0) || (b.meters?.toromi ?? 0) - (a.meters?.toromi ?? 0));
  } else if (filter.sort === "mania") {
    sorted.sort((a, b) => (b.meters?.mania ?? 0) - (a.meters?.mania ?? 0) || (b.meters?.toromi ?? 0) - (a.meters?.toromi ?? 0));
  }

  return sorted;
}

const REASON_HIGHLIGHTS: Record<string, string> = {
  asahiyu: "シャワーまで源泉100%という鮮度の高さは十勝の中でも別格です。気泡を含んだ熱めのモール泉で一気に温まれます。",
  himawari: "白樺の香るフィンランド式サウナと、日高山脈の伏流水水風呂の組み合わせで頭をすっきりリセットできます。",
  tanukinosato: "マンション半地下の穴場感とpH8.9の強いとろみ。静かに湯と向き合いたい夜にちょうど良い一湯です。",
  roma: "昭和51年開業のレトロな空間と地下1,200mの源泉100%。そのまま館内食堂でラーメンまで完結します。",
  suikoen: "露天・寝湯・電気風呂・サウナまで揃う使い勝手の良さが強みです。日常の疲れを気負わず流せます。",
  konan: "朝6時から源泉100%かけ流しとセルフロウリュに入れる希少な銭湯。熱めの湯で気持ちよく体を起こせます。",
  yayoinoyu: "保温力が高い塩化物泉の「熱の湯」なので湯冷めしにくく、洞窟風呂や壺風呂でのんびり過ごせます。",
  hokkaidohotel: "モール温泉をサウナ石にかける名物「モーリュ」と森の露天風呂で、街中にいながら非日常を味わえます。",
  hounomai: "音更・木野エリアで銭湯価格の源泉かけ流し＋オートロウリュ。帰り道の動線も含めて負担が少ない選択です。",
  yuyukan: "植物繊維が沈殿するほど濃厚なモール泉と23:30までの営業。遅い時間でも焦らず浸かれるのが安心です。",
  hananoyu: "十勝平野を見渡す露天と低温オンドルを備え、時間を気にせずのんびり過ごせます。"
};

// AI提案インターフェース（画面から呼ぶのはこの関数だけ）
// サーバーの /api/suggest に「本音」と「候補の ID」だけを送り、Claude に選んでもらう。
// API キーはサーバー側にだけ置く。通信の失敗・時間切れ・不正な答えのときは、
// 下の簡易版（キーワードで点数をつける方法）に戻すので、画面は止まらない。
// 別のドメインの API を指すと、ブラウザの CORS で止まる（API 側は同じ場所から呼ばれる前提で作っている）
const SUGGEST_API_URL: string =
  (import.meta.env.VITE_SUGGEST_API_URL as string | undefined) || "/api/suggest";
const SUGGEST_TIMEOUT_MS = 25_000;
/** 対談は書く量が多いので長めに待つ（サーバー側の対談の待ち時間 合計 38 秒より長くする） */
const DIALOGUE_TIMEOUT_MS = 45_000;

export async function suggestOnsen(params: {
  query: string;
  candidates: Onsen[];
  /** AI のペルソナ。省略時は標準の「温泉ソムリエ」。一覧は server/personaCatalog.ts の PERSONAS */
  persona?: PersonaId;
  /**
   * 利用者の今いる場所（省略可）。付けると近さも考えて選ぶ。位置の取得（navigator.geolocation と許可）は画面側で行う。
   * 送る前に約 1km の粗さに丸める。AI には座標ではなく各候補までの距離だけが渡る
   */
  location?: LatLng;
}): Promise<AiSuggestionResult> {
  try {
    return await requestAiSuggestion(
      params.query,
      params.candidates,
      params.persona,
      undefined,
      params.location
    );
  } catch (error) {
    console.warn("[suggestOnsen] AI提案に失敗したため、簡易版で選びます", error);
    return suggestOnsenLocally(params);
  }
}

/**
 * ペルソナ 2 人の対談で 1 湯を決める（画面から呼ぶ入口）。
 * 2 人が 2〜3 言ずつ話し、最後に 2 人で 1 湯に決める。会話は結果の dialogue（ふつう 4〜6 行、多くて 8 行）に入る。
 * - personas は一覧（PERSONAS）にある別々の 2 人。1 人目から話し始める
 * - 2 人が正しくなければ（同じ人・知らない ID）、1 人目（使えなければ標準のソムリエ）のふつうの提案を返す（dialogue なし）
 * - AI が使えないときは簡易版（source: "local"、dialogue なし）
 */
export async function suggestDialogue(params: {
  query: string;
  candidates: Onsen[];
  personas: [PersonaId, PersonaId];
  /** 利用者の今いる場所（省略可）。suggestOnsen と同じ */
  location?: LatLng;
}): Promise<AiDialogueResult> {
  const [first, second] = params.personas ?? [];
  if (!isPersonaId(first) || !isPersonaId(second) || first === second) {
    console.warn("[suggestDialogue] 別々の 2 人が選ばれていないので、ふつうの提案にします", params.personas);
    return suggestOnsen({
      query: params.query,
      candidates: params.candidates,
      persona: isPersonaId(first) ? first : undefined,
      location: params.location
    });
  }
  try {
    return await requestAiSuggestion(
      params.query,
      params.candidates,
      first,
      [first, second],
      params.location
    );
  } catch (error) {
    console.warn("[suggestDialogue] AI の対談に失敗したため、簡易版で選びます", error);
    return suggestOnsenLocally(params);
  }
}

async function requestAiSuggestion(
  query: string,
  candidates: Onsen[],
  persona: PersonaId | undefined,
  dialoguePersonas?: [PersonaId, PersonaId],
  location?: LatLng
): Promise<AiDialogueResult> {
  const origin = normalizeLocation(location);
  const text = query.trim();
  const byId = new Map(candidates.map((o) => [o.id, o]));
  if (byId.size > SUGGEST_LIMITS.maxCandidates) {
    console.warn(`[suggestOnsen] 候補が ${byId.size} 件あり、先頭の ${SUGGEST_LIMITS.maxCandidates} 件だけを AI に渡します`);
  }
  const body: SuggestApiRequest = {
    query: text.slice(0, SUGGEST_LIMITS.maxQueryChars),
    candidateIds: [...byId.keys()].slice(0, SUGGEST_LIMITS.maxCandidates),
    ...(dialoguePersonas
      ? { dialogue: { personas: dialoguePersonas } }
      : persona
        ? { persona }
        : {}),
    ...(origin ? { location: origin } : {})
  };

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    dialoguePersonas ? DIALOGUE_TIMEOUT_MS : SUGGEST_TIMEOUT_MS
  );
  let data: Partial<SuggestApiResponse>;
  try {
    // 返事の本文を読み終えるまでを待ち時間に含める
    const res = await fetch(SUGGEST_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`suggest API status ${res.status}`);
    data = (await res.json()) as Partial<SuggestApiResponse>;
  } finally {
    clearTimeout(timer);
  }
  const primary = typeof data.primaryId === "string" ? byId.get(data.primaryId) : undefined;
  if (!primary || typeof data.reason !== "string" || !data.reason) {
    throw new Error("suggest API returned an invalid result");
  }
  const runnerUps = (Array.isArray(data.runnerUps) ? data.runnerUps : [])
    .filter(
      (r): r is { id: string; score: number } =>
        typeof r === "object" && r !== null && typeof r.id === "string" &&
        byId.has(r.id) && r.id !== primary.id
    )
    .slice(0, SUGGEST_LIMITS.maxRunnerUps)
    .map((r) => ({ id: r.id, score: Number(r.score) || 0 }));

  // 対談を頼んだのに会話が使えない形なら、失敗として簡易版に戻す（サーバーでも確かめているが念のため）
  let dialogue: DialogueLine[] | undefined;
  if (dialoguePersonas) {
    dialogue = readDialogue(data.dialogue, dialoguePersonas);
    if (!dialogue) throw new Error("suggest API returned an invalid dialogue");
  }

  return {
    primaryId: primary.id,
    matchScore: Number(data.matchScore) || 0,
    runnerUps,
    reason: data.reason,
    routine: primary.routine,
    afterCombo: primary.afterCombo,
    queryUsed: text || `絞り込み候補（${candidates.length}件）から自動選定`,
    // 答えでは「考え中」は使わない（考えている間は画面側が出す）。外れたらにっこり
    expression: isAnswerExpression(data.expression) ? data.expression : "smile",
    source: "ai",
    ...(dialogue ? { dialogue } : {})
  };
}

function readDialogue(
  value: unknown,
  personas: [PersonaId, PersonaId]
): DialogueLine[] | undefined {
  // サーバーと同じ決まり（4〜8 行・1 人 2 回以上・1 行の長さ）で確かめる。途中で切ると合意の行が消えるので、切らずに断る
  if (
    !Array.isArray(value) ||
    value.length < SUGGEST_LIMITS.minDialogueLines ||
    value.length > SUGGEST_LIMITS.maxDialogueLines
  ) {
    return undefined;
  }
  const lines: DialogueLine[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) return undefined;
    const { persona, text, expression } = item as Record<string, unknown>;
    const speaker = personas.find((id) => id === persona);
    if (!speaker) return undefined;
    if (typeof text !== "string" || !text.trim()) return undefined;
    lines.push({
      persona: speaker,
      text: text.trim().slice(0, SUGGEST_LIMITS.maxDialogueLineChars),
      expression: isAnswerExpression(expression) ? expression : "normal"
    });
  }
  if (personas.some((id) => lines.filter((l) => l.persona === id).length < 2)) return undefined;
  return lines;
}

// 簡易版（AI が使えないときの代わり）。キーワードの一致で点数をつける
async function suggestOnsenLocally(params: {
  query: string;
  candidates: Onsen[];
  location?: LatLng;
}): Promise<AiSuggestionResult> {
  const { query, candidates } = params;
  const origin = normalizeLocation(params.location);
  // 泊まりの相談なら、泊まれる施設を大きく上げる（AI が使えないときも、日帰りの湯を 1 位にしないように）
  const stay = isStayRequest(query);
  const text = query.trim();

  // デモ用の軽い待機演出（API呼び出し風）
  await new Promise((resolve) => setTimeout(resolve, 420));

  const scored = candidates.map((o) => {
    let score = 64;
    o.keywords.forEach((kw) => {
      if (text.includes(kw)) score += 11;
    });
    if ([o.name, o.shortName, o.area, o.subArea].some((part) => text.includes(part))) {
      score += 18;
    }
    score += (o.meters?.mania ?? 0) * 1.4 + (o.meters?.toromi ?? 0) * 1.1;
    // 現在地があれば、近い湯を少し上げる（0km で +8、32km 以上は 0）
    if (stay && (o.flags.lodging || o.access === "宿泊者向け")) score += 30;
    if (origin) {
      const d = distanceKm(origin, o.coords);
      if (Number.isFinite(d)) score += Math.max(0, 8 - d / 4); // 座標が壊れた施設は足さない
    }

    return { onsen: o, score: Math.min(99, Math.round(score)) };
  });

  scored.sort((a, b) => b.score - a.score);

  const primary = scored[0];
  const runnerUps = scored.slice(1, 3).map((item) => ({
    id: item.onsen.id,
    score: item.score
  }));

  const intro = text
    ? `「${text.slice(0, 42)}${text.length > 42 ? "…" : ""}」の相談内容を踏まえ、`
    : `絞り込んだ${candidates.length}件の候補から、`;

  const reason = `${intro}『${primary.onsen.name}』を選びました。${REASON_HIGHLIGHTS[primary.onsen.id] ?? ""}`;

  return {
    primaryId: primary.onsen.id,
    matchScore: primary.score,
    runnerUps,
    reason,
    routine: primary.onsen.routine,
    afterCombo: primary.onsen.afterCombo,
    queryUsed: text || `絞り込み候補（${candidates.length}件）から自動選定`,
    // 簡易版に戻ったことは source で分かるようにし、顔はふつうにする
    // （sorry は「今は営業時間外」の意味で AI が使うので、ここでは使わない）
    expression: "normal",
    source: "local"
  };
}
