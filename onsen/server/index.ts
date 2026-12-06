import {
  createSupabaseOnsenSource,
  staticOnsenSource
} from "./onsenSource";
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
  /**
   * 試験・デモ用に「今」を固定する（例: 2026-12-05T23:30:00+09:00）。本番では設定しない。
   * サーバー側の環境変数だけで変えられる（画面からは変えられない）。
   */
  SUGGEST_NOW?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

export function createSuggestHandler(env: SuggestEnv) {
  let fixedNow: Date | null = env.SUGGEST_NOW ? new Date(env.SUGGEST_NOW) : null;
  if (fixedNow && Number.isNaN(fixedNow.getTime())) {
    console.warn("[suggest] SUGGEST_NOW の日時が読めないので無視します（例: 2026-12-05T23:30:00+09:00）");
    fixedNow = null;
  } else if (fixedNow) {
    console.warn(`[suggest] SUGGEST_NOW で「今」を ${env.SUGGEST_NOW} に固定しています（試験用。本番では設定しない）`);
  }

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
      now: fixedNow ? () => fixedNow : undefined,
      source
    });
}
