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

// Node の型（@types/node）を足さずに、使う形だけを書いておく（Node 以外の環境では process が無いこともある）
declare const process: { env?: Record<string, string | undefined> } | undefined;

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
  // 本番（NODE_ENV=production）では、消し忘れても「今」を固定しない
  const isProduction = typeof process !== "undefined" && process.env?.NODE_ENV === "production";
  if (isProduction && env.SUGGEST_NOW) {
    console.warn("[suggest] 本番では SUGGEST_NOW を無視します（試験用の設定が残っています）");
  }
  let fixedNow: Date | null = env.SUGGEST_NOW && !isProduction ? new Date(env.SUGGEST_NOW) : null;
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
