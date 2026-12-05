// AI提案 API（POST /api/suggest）の入出力の形。
// 画面側（src/lib/suggestOnsen.ts）とサーバー側の両方がこの形を使う。

/** 画面 → サーバー。施設の中身は送らず、ID だけを送る（サーバー側で実在データを引く） */
export interface SuggestApiRequest {
  query: string;
  candidateIds: string[];
}

/** サーバー → 画面。入浴ルーティン・湯上がりコンボは施設データにあるので、画面側で補う */
export interface SuggestApiResponse {
  primaryId: string;
  matchScore: number;
  runnerUps: Array<{ id: string; score: number }>;
  reason: string;
}

/** 1 回あたりの上限（使いすぎ・悪用の対策）。画面側もこれに合わせて送る */
export const SUGGEST_LIMITS = {
  maxBodyBytes: 8_192,
  maxQueryChars: 400,
  maxCandidates: 30,
  maxReasonChars: 400,
  maxRunnerUps: 2
} as const;
