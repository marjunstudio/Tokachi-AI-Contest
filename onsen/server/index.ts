import { staticOnsenSource } from "./onsenSource";
import { handleSuggestRequest } from "./suggestHandler";

// 公開先ごとの入口から呼ぶ共通の組み立て。
// 例（Vercel / Netlify / Cloudflare など、Web 標準の Request を受けるもの）:
//   const handle = createSuggestHandler(process.env);
//   export default { fetch: handle };  // 書き方は公開先の形式に合わせる
// 手元の開発サーバーでは vite.config.ts から呼んでいる。

export interface SuggestEnv {
  ANTHROPIC_API_KEY?: string;
  /** モデルを替えたいときだけ設定する（例: claude-sonnet-5-5） */
  SUGGEST_MODEL?: string;
}

export function createSuggestHandler(env: SuggestEnv) {
  return (request: Request) =>
    handleSuggestRequest(request, {
      apiKey: env.ANTHROPIC_API_KEY,
      model: env.SUGGEST_MODEL,
      source: staticOnsenSource
    });
}
