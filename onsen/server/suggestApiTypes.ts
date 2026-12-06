import type { LatLng } from "../src/types/onsen";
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
   * 付けると「ペルソナ 2 人の対談」にする（persona は送らない。送られても無視する）。
   * personas は一覧にある別々の 2 人で、1 人目から話し始める。
   */
  dialogue?: { personas: [PersonaId, PersonaId] };
  /**
   * 利用者の今いる場所（省略可）。付けると、各候補までの直線距離を AI に渡し、近さも考えて選ぶ。
   * 画面側で約 1km の粗さ（小数 2 桁）に丸めて送る。サーバーは座標を AI に送らず、ログにも残さない
   */
  location?: LatLng;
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
  /**
   * 対談を頼んだときだけ付く（ふつう 4〜6 行、多くて 8 行。1 人 2 回以上）。
   * 「1 人目から話し始め、交互に話し、最後に primaryId の 1 湯で合意する」は AI への指示で、コードでは確かめていない
   */
  dialogue?: DialogueLine[];
}

/** 1 回あたりの上限（使いすぎ・悪用の対策）。画面側もこれに合わせて送る */
export const SUGGEST_LIMITS = {
  maxBodyBytes: 8_192,
  maxQueryChars: 400,
  maxCandidates: 100, // 十勝全域の施設一覧（2026-12-06 時点で 62 件）を全部渡せるように
  maxReasonChars: 400,
  maxRunnerUps: 2,
  /**
   * 対談の行数。AI には 4〜6 行（2 人が 2〜3 言ずつ）と頼むが、少し長いだけの会話を捨てないよう、受け取るのは 8 行まで
   * （途中で切ると最後の合意の行が消えるので、切らずに全体を使う）
   */
  minDialogueLines: 4,
  maxDialogueLines: 8,
  /** 対談の 1 行の長さの上限（指示は 40〜90 字ほど） */
  maxDialogueLineChars: 150
} as const;
