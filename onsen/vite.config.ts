import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage } from "node:http";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

// 手元の開発サーバー（npm run dev）で /api/suggest を動かすためのもの。
// 本番の公開先では、server/index.ts の createSuggestHandler をその公開先の入口から呼ぶ。
// API キーは onsen/.env の ANTHROPIC_API_KEY から読む（VITE_ で始まらないので画面には出ない）。
function suggestApiDevPlugin(env: Record<string, string>): Plugin {
  return {
    name: "onsen-suggest-api-dev",
    configureServer(server) {
      server.middlewares.use("/api/suggest", async (req, res) => {
        try {
          const body = await readBody(req, 8_192); // 本番と同じ上限（SUGGEST_LIMITS.maxBodyBytes）
          if (body === null) {
            res.statusCode = 413;
            res.end();
            return;
          }
          const headers = new Headers();
          // 本文はすでに読み終えているので、中身の種類だけを渡す（長さや転送方式のヘッダーは渡さない）
          const contentType = req.headers["content-type"];
          if (typeof contentType === "string") headers.set("content-type", contentType);
          const method = req.method ?? "GET";
          const request = new Request("http://localhost/api/suggest", {
            method,
            headers,
            body: method === "GET" || method === "HEAD" ? undefined : body
          });

          const mod = (await server.ssrLoadModule("/server/index.ts")) as typeof import("./server/index");
          const response = await mod.createSuggestHandler({
            ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY,
            SUGGEST_MODEL: env.SUGGEST_MODEL,
            SUGGEST_NOW: env.SUGGEST_NOW,
            SUPABASE_URL: env.SUPABASE_URL,
            SUPABASE_ANON_KEY: env.SUPABASE_ANON_KEY,
            VITE_SUPABASE_URL: env.VITE_SUPABASE_URL,
            VITE_SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY
          })(request);

          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          console.error("[suggest-dev] 開発用 API でエラー", error instanceof Error ? error.message : error);
          res.statusCode = 500;
          res.end();
        }
      });
    }
  };
}

/** 本文を読む。上限を超えたら null を返す */
function readBody(req: IncomingMessage, limit: number): Promise<Buffer | null> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let tooLarge = false;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        tooLarge = true;
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(tooLarge ? null : Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, "");
  return {
    plugins: [react(), suggestApiDevPlugin(env)]
  };
});
