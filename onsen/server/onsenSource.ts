import { createClient } from "@supabase/supabase-js";
import { TOKACHI_ONSEN_DATA } from "../src/data/onsenData.js";
import {
  mapRowToOnsen,
  ONSEN_SELECT_COLUMNS,
  type OnsenRow
} from "../src/lib/onsenMapper.js";
import type { Onsen } from "../src/types/onsen";

// サーバー側の施設データの取り出し口。
// AI にはここで引いた実在データだけを渡す（画面から送られた文章は施設データとして使わない）。
// DB や API に移すときは、OnsenSource を満たす別の実装を作って index.ts で差し替える。
export interface OnsenSource {
  /** 指定した ID の施設を返す。存在しない ID は無視する */
  getByIds(ids: string[]): Promise<Onsen[]>;
}

export const staticOnsenSource: OnsenSource = {
  async getByIds(ids) {
    // 画面側が絞り込み・並べ替えた順番を保つ
    const byId = new Map(TOKACHI_ONSEN_DATA.map((o) => [o.id, o]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }
};

export function createSupabaseOnsenSource(config: {
  url: string;
  anonKey: string;
}): OnsenSource {
  const client = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  return {
    async getByIds(ids) {
      if (ids.length === 0) return [];

      const { data, error } = await client
        .from("onsens")
        .select(ONSEN_SELECT_COLUMNS)
        .in("slug", ids);

      if (error || !data || data.length === 0) {
        console.warn(
          "[suggest] Supabase からの候補施設取得に失敗したため静的データを使用します:",
          error?.message ?? "empty"
        );
        return staticOnsenSource.getByIds(ids);
      }

      const byId = new Map(
        (data as unknown as OnsenRow[]).map((row) => {
          const onsen = mapRowToOnsen(row);
          return [onsen.id, onsen] as const;
        })
      );
      return ids.flatMap((id) => byId.get(id) ?? []);
    }
  };
}
