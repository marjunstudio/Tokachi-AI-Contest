import { isBudgetAdmission } from "./admission";
import { getSpringQuality, normalizeOnsenSearch } from "./springQuality";
import type {
  AiSuggestionResult,
  Onsen,
  SearchFilterState
} from "../types/onsen";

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

// Aさん担当: AI提案インターフェース
// 本番ではこの関数の中身を Gemini API 等への fetch に差し替えるだけで移行できる
export async function suggestOnsen(params: {
  query: string;
  candidates: Onsen[];
}): Promise<AiSuggestionResult> {
  const { query, candidates } = params;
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
    queryUsed: text || `絞り込み候補（${candidates.length}件）から自動選定`
  };
}
