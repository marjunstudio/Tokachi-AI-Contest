# AGENTS.md

このリポジトリで作業するすべての AI コーディングエージェント（Claude Code / Cursor / Codex / Antigravity 等）向けの共通ルールです。

## 1. プロジェクト概要

- **アプリ**: `onsen/` — とかち湯めぐり（十勝の温泉検索 × AIソムリエ提案）
- **仕様書**: 実装前に必ず `onsen/SPEC.md` を参照すること。
- **技術スタック**: Vite + React 18 + TypeScript（strict）+ CSS Modules + Supabase（PostgreSQL）+ Anthropic Claude API（`/api/suggest`）

## 2. よく使うコマンド

```sh
# 依存インストール
npm --prefix onsen install

# 開発サーバー起動
npm --prefix onsen run dev

# 型チェック＋本番ビルド（作業完了前に必ず実行）
npm --prefix onsen run build
```

## 3. 3人チーム開発・コンフリクト防止ルール

3人並列で開発するため、**依頼された担当範囲外のファイルを勝手にリファクタリング・変更しないこと**。

### ブランチ運用
- `main` ブランチへ直接作業・コミットせず、必ず `feature/<機能名>` ブランチを切って作業すること（例: `feature/search-filter`, `feature/ai-suggest`, `feature/map-ui`）。
- 変更後はビルド（`npm --prefix onsen run build`）が通ることを確認してから、PR 経由で `main` へマージすること。

### ファイル分担

- **共通ファイル（明示的な指示がない限り変更しない）**:
  - `onsen/src/types/onsen.ts`
  - `onsen/src/App.tsx` / `onsen/src/App.module.css`
  - `onsen/src/index.css`
- **データ・ロジック担当**:
  - `onsen/src/data/onsenData.ts` / `onsenDirectory.ts` 等
  - `onsen/src/lib/onsenRepository.ts` / `onsenMapper.ts` / `supabaseClient.ts`
  - `onsen/src/lib/suggestOnsen.ts`
  - `onsen/server/`（AI提案 API サーバー）
  - `onsen/supabase/`（DB スキーマ・シード SQL）
- **検索・AI相談UI担当**:
  - `onsen/src/components/SearchPanel.tsx` / `.module.css`
  - `onsen/src/components/PersonaChat.tsx` / `.module.css` / `ChatVoiceInput.tsx`
- **地図・詳細UI担当**:
  - `onsen/src/components/TokachiMap.tsx` / `.module.css`
  - `onsen/src/components/OnsenDetail.tsx` / `.module.css`

## 4. UIデザイン方針（厳守）

「AIが生成したっぽい派手なUI」を避け、普段使いできる落ち着いた実用アプリの見た目を維持すること。

- **禁止**:
  - グラデーション（`linear-gradient`, `radial-gradient`）の使用
  - 発光シャドウ（glow系 `box-shadow`）
  - 意味のない英語の飾り見出し・バッジ（例: `STEP 01`, `DEMO PROTOTYPE`, `POWERED BY AI`）
  - 過度なアニメーション
- **原則**:
  - `onsen/src/index.css` で定義された単色CSS変数（生成り・白ベース＋墨黒テキスト＋琥珀茶アクセント `#9a5b13`）と 1px ボーダーで構成する。
  - スタイルは各コンポーネントの `.module.css` に閉じ込め、グローバルCSSを汚染しない。
  - 新しい外部ライブラリ（Tailwind や UIフレームワーク等）は合意なしに追加しない。

## 5. 実装・検証の約束

- AI提案ロジックは `onsen/src/lib/suggestOnsen.ts` と `onsen/server/` に閉じ込め、UIコンポーネントから直接外部APIを叩かないこと。
- 施設情報はハルシネーションを防ぐため、必ず Supabase DB または `onsen/src/data/onsenData.ts` の実在マスターデータを参照（Grounding）すること。
- **仕様・ドキュメントの同期（必須）**: 機能仕様・データ構造・ディレクトリ構成・環境変数を変更した場合は、実装と同じタイミングで `README.md`・`onsen/SPEC.md`・`onsen/.env.example` も必ず最新の状態に更新すること。
- 変更後は必ず `npm --prefix onsen run build` を実行し、TypeScript の型エラーとビルドが通ることを確認してから完了とすること。
