import { TOKACHI_ONSEN_DATA } from "../src/data/onsenData";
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
