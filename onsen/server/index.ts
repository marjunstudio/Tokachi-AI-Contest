import {
  createSupabaseOnsenSource,
  staticOnsenSource
} from "./onsenSource.js";
import { handleSuggestRequest } from "./suggestHandler.js";

// 公開先ごとの入口から呼ぶ共通の組み立て。
// 例（Vercel / Netlify / Cloudflare など、Web 標準の Request を受けるもの）:
//   const handle = createSuggestHandler(process.env);
//   export default { fetch: handle };  // 書き方は公開先の形式に合わせる
// 手元の開発サーバーでは vite.config.ts から呼んでいる。

export interface SuggestEnv {
  ANTHROPIC_API_KEY?: string;
  /** モデルを替えたいときだけ設定する（例: claude-sonnet-5-5） */
  SUGGEST_MODEL?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

export function createSuggestHandler(env: SuggestEnv) {
  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const supabaseAnonKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  const source =
    supabaseUrl && supabaseAnonKey
      ? createSupabaseOnsenSource({ url: supabaseUrl, anonKey: supabaseAnonKey })
      : staticOnsenSource;

  return (request: Request) =>
    handleSuggestRequest(request, {
      apiKey: env.ANTHROPIC_API_KEY,
      model: env.SUGGEST_MODEL,
      source
    });
}
