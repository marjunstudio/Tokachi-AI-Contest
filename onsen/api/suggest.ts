import { createSuggestHandler, type SuggestEnv } from "../server/index.js";

// Vercel Functions（Node.js ランタイム）の /api/suggest 入口。
// @types/node を追加せずに型チェックを通すため、参照する process.env だけ最小限で宣言する。
declare const process: { env: SuggestEnv };

const handle = createSuggestHandler(process.env);

export function POST(request: Request): Promise<Response> {
  return handle(request);
}
