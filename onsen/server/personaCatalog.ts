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

export function isPersonaId(value: unknown): value is PersonaId {
  return typeof value === "string" && (PERSONA_IDS as readonly string[]).includes(value);
}
