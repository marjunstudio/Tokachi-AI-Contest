// AI ソムリエのペルソナ一覧（画面に出す名前と説明）。
// 画面側はここから選択肢を作り、選んだ id だけを suggestOnsen に渡す。
// 口調や選び方の指示（AI への指示文）はサーバー側の personaPrompts.ts にある。

export const PERSONA_IDS = ["sommelier", "joren", "saunner", "guide", "toji"] as const;
export type PersonaId = (typeof PERSONA_IDS)[number];

export const DEFAULT_PERSONA: PersonaId = "sommelier";

export interface PersonaInfo {
  id: PersonaId;
  /** 画面に出す名前 */
  label: string;
  /** 画面に出す一言の説明 */
  description: string;
}

export const PERSONAS: readonly PersonaInfo[] = [
  { id: "sommelier", label: "温泉ソムリエ", description: "要望と施設の特徴をバランスよく見て選びます" },
  { id: "joren", label: "銭湯の常連おやじ", description: "鮮度と安さにうるさい、十勝弁の常連さん" },
  { id: "saunner", label: "サウナー", description: "サウナ・水風呂・外気浴の流れで選びます" },
  { id: "guide", label: "観光案内のお姉さん", description: "初めてでも入りやすい湯を、ていねいに案内" },
  { id: "toji", label: "湯治の先生", description: "泉質や湯温から、体の調子に合う湯を説明" }
];

/**
 * キャラ絵の表情。使い分けの例:
 *   normal 選んだとき・待っているとき / thinking AI が考えている間 / smile ふつうのおすすめ /
 *   confident 合い具合が高いとき / caring 体を気づかう本音のとき / troubled 温泉と関係ない質問 /
 *   surprised 意外な要望 / sorry AI が使えず簡易版に戻ったとき
 */
export const PERSONA_EXPRESSIONS = [
  "normal", "thinking", "smile", "confident", "caring", "troubled", "surprised", "sorry"
] as const;
export type PersonaExpression = (typeof PERSONA_EXPRESSIONS)[number];

/** AI が答えのときに選べる表情（"thinking" は考えている間に画面側で出すので、答えでは選ばない） */
export const ANSWER_EXPRESSIONS = [
  "smile", "confident", "caring", "troubled", "surprised", "sorry", "normal"
] as const satisfies readonly PersonaExpression[];

export type AnswerExpression = (typeof ANSWER_EXPRESSIONS)[number];

export function isAnswerExpression(value: unknown): value is AnswerExpression {
  return typeof value === "string" && (ANSWER_EXPRESSIONS as readonly string[]).includes(value);
}

export function isPersonaExpression(value: unknown): value is PersonaExpression {
  return typeof value === "string" && (PERSONA_EXPRESSIONS as readonly string[]).includes(value);
}

/**
 * キャラ絵の場所（onsen/public/personas/ に置いてある）。
 * size: "face" は顔まわり 256×256（丸いアイコン向き）、"full" は全体 512×512。背景は生成り色。
 */
export function personaImageUrl(
  id: PersonaId,
  expression: PersonaExpression = "normal",
  size: "face" | "full" = "face"
): string {
  // アプリがサブフォルダに公開されても見つかるように、Vite の BASE_URL を頭に付ける（サーバー側から呼ばれたときは "/"）
  const base = (import.meta.env?.BASE_URL as string | undefined) ?? "/";
  return `${base}personas/${id}/${expression}${size === "face" ? "-face" : ""}.webp`;
}

export function isPersonaId(value: unknown): value is PersonaId {
  return typeof value === "string" && (PERSONA_IDS as readonly string[]).includes(value);
}
