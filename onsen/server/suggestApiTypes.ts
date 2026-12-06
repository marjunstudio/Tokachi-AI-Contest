import type { AnswerExpression, PersonaExpression, PersonaId } from "./personaCatalog";

// AI提案 API（POST /api/suggest）の入出力の形。
// 画面側（src/lib/suggestOnsen.ts）とサーバー側の両方がこの形を使う。

/** 画面 → サーバー。施設の中身は送らず、ID だけを送る（サーバー側で実在データを引く） */
export interface SuggestApiRequest {
  query: string;
  candidateIds: string[];
  /** 省略時は標準の「温泉ソムリエ」 */
  persona?: PersonaId;
  /**
   * 付けると「ペルソナ 2 人の対談」にする（persona は使わない）。
   * personas は一覧にある別々の 2 人で、1 人目から話し始める。
   */
  dialogue?: { personas: [PersonaId, PersonaId] };
}

/** 対談の 1 行（1 人の 1 回の発言） */
export interface DialogueLine {
  /** 話している人。リクエストで選んだ 2 人のどちらか */
  persona: PersonaId;
  text: string;
  /** その発言のときの表情 */
  expression: AnswerExpression;
}

/** サーバー → 画面。入浴ルーティン・湯上がりコンボは施設データにあるので、画面側で補う */
export interface SuggestApiResponse {
  primaryId: string;
  matchScore: number;
  runnerUps: Array<{ id: string; score: number }>;
  reason: string;
  /** 理由文を話すときの表情（AI が ANSWER_EXPRESSIONS から選ぶ） */
  expression: PersonaExpression;
  /** 対談を頼んだときだけ付く（4〜6 行。2 人が交互に話し、最後に primaryId の 1 湯で合意する） */
  dialogue?: DialogueLine[];
}

/** 1 回あたりの上限（使いすぎ・悪用の対策）。画面側もこれに合わせて送る */
export const SUGGEST_LIMITS = {
  maxBodyBytes: 8_192,
  maxQueryChars: 400,
  maxCandidates: 100, // 十勝全域の施設一覧（2026-12-06 時点で 62 件）を全部渡せるように
  maxReasonChars: 400,
  maxRunnerUps: 2,
  /** 対談の行数（2 人が 2〜3 言ずつ） */
  minDialogueLines: 4,
  maxDialogueLines: 6,
  /** 対談の 1 行の長さの上限（指示は 40〜90 字ほど） */
  maxDialogueLineChars: 150
} as const;
