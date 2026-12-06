# 十勝AIアプリコンテスト2026（Tokachi-AI-Contest）

十勝の暮らしに根ざしたAIアプリ開発コンテスト向けのワークスペースです。

## ディレクトリ構成

- `onsen/` — **とかち湯めぐり**（Vite + React + TypeScript + Supabase + Claude API）
  - `onsen/SPEC.md` — 機能設計・UI方針の仕様書
  - `onsen/src/` — フロントエンド本体
  - `onsen/api/` — Vercel Functions 用の API 入口（`/api/suggest`）
  - `onsen/server/` — AIソムリエ提案 API の本体ロジック
  - `onsen/supabase/` — Supabase 用テーブル定義（`schema.sql`）・初期データ（`seed.sql`）
  - `onsen/vercel.json` — Vercel デプロイ設定（Vite / Function タイムアウト）
- `docs/` — イベント資料・調査メモ

---

## 環境構築・起動方法（`onsen/`）

### 前提環境
- Node.js 18 以上（推奨: 20 LTS）
- npm 9 以上

### 1. リポジトリの取得
```sh
git clone https://github.com/marjunstudio/Tokachi-AI-Contest.git
cd Tokachi-AI-Contest
```

### 2. 依存パッケージのインストール
```sh
cd onsen
npm install
```

### 3. 環境変数の設定（任意）
DB・AI提案・Google マップ連携を使う場合は、`onsen/.env.example` を `onsen/.env.local` にコピーして必要な値を書き換えます。未設定のままでもローカル静的データ＋OpenStreetMap＋簡易提案へ自動フォールバックするため、そのまま起動できます。

### 4. ローカル開発サーバーの起動
```sh
npm run dev
```
ターミナルに表示される URL（通常 `http://localhost:5173`）をブラウザで開きます。開発サーバーは `/api/suggest` も同時に起動します。

### 5. 型チェック・本番ビルドの確認
コミットやプルリクエストの前に、型エラーがないか確認します。
```sh
npm run build
```

---

## Vercel へのデプロイ手順

GitHub リポジトリを Vercel にインポートするだけで、フロントエンドと `/api/suggest`（`onsen/api/suggest.ts`）をまとめて公開できます。

1. Vercel のダッシュボードで **Add New... > Project** からこのリポジトリを選択する。
2. **Root Directory** に `onsen` を指定する（Framework Preset は `Vite` が自動選択されます）。
3. **Environment Variables** に必要な環境変数を登録する（詳細は `onsen/.env.example` を参照）。
   - `ANTHROPIC_API_KEY`（AI ソムリエ提案を有効にする場合。未設定時は簡易提案にフォールバック）
   - `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`（Supabase DB を使う場合。未設定時は静的データにフォールバック）
   - `VITE_GOOGLE_MAPS_API_KEY` / `VITE_GOOGLE_MAPS_MAP_ID`（任意。未設定時は OpenStreetMap）
4. **Deploy** を実行する。

---

## AIソムリエ提案 API（`/api/suggest`）

- `onsen/server/suggestHandler.ts` が Anthropic Claude API へ問い合わせ、構造化 JSON でおすすめ 1 湯・次点 2 湯・理由文を返します。
- ハルシネーションを防ぐため、AI には画面からの自由入力ではなくサーバー側で DB（または静的マスターデータ）から取得した実在施設情報のみを渡します。
- `ANTHROPIC_API_KEY` はサーバー側の環境変数として扱い、フロントエンドには露出しません。
- ペルソナ（口調）・キャラの表情（`expression`）・営業時間の考慮に対応しています（詳しくは `onsen/SPEC.md` の 5.2）。
- ペルソナ 2 人の対談（`suggestDialogue`）: 選んだ 2 人が 2〜3 言ずつ話し合い、最後に 2 人で 1 湯に決めます。会話は `dialogue`（ふつう 4〜6 行・多くて 8 行、1 行ごとに話し手と表情つき）で返ります。
- 泊まりの相談では、泊まれる施設（`flags.lodging`、DB の `is_lodging`）の中から選びます。
- 現在地（`location`、省略可）を渡すと、近さも考えて選びます。AI には座標ではなく各施設までの距離だけを渡します。

---

## 温泉マップ

施設マップは十勝19市町村で絞り込めます。北海道全体が見えるところまで縮小でき、十勝の外側は少し暗く表示します。地図の中心は十勝内に制限しています。施設の詳細にある Google マップのボタンからは、その施設を Google マップで開けます。

施設は温泉マークで表示します。「現在地を表示」を押して位置情報を許可すると、十勝内の現在地に地図が移動し、青い点を表示します。スマホで現在地を試す場合は、HTTPSで開いてください。開発機の `localhost` でも利用できます。

境界表示は、国土交通省の[国土数値情報（行政区域データ）](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html)を簡略化した [ricewin/simplify-japan-geojson](https://github.com/ricewin/simplify-japan-geojson)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）から、十勝19市町村を結合した外周を使っています。

施設マップの背景をGoogle マップにして全施設のピンを表示する場合は、Maps JavaScript APIを有効にしたプロジェクトのブラウザ用キーを `onsen/.env.local` に設定してください。Google Cloudでキーの利用先を公開サイトとローカル開発用のURLに制限してください。

```env
VITE_GOOGLE_MAPS_API_KEY=
VITE_GOOGLE_MAPS_MAP_ID=
```

`VITE_GOOGLE_MAPS_MAP_ID` を省略するとGoogleのテスト用マップIDを使います。キー未設定時は、施設マップに色を抑えた OpenStreetMap を表示します。

掲載対象は公開案内で確認できる温泉施設です。温泉を使う足湯や季節限定の浴場も含め、利用区分と施設ごとの出典は詳細画面で確認できます。施設データは `onsen/src/data/onsenData.ts` と `onsen/src/data/onsenDirectory.ts` にあります。

## 3人チーム開発のルール（ブランチ運用・ファイル分担）

### ブランチ運用
- `main` ブランチへ直接コミットせず、必ず `feature/<機能名>` ブランチを切って作業します。
  - 例: `feature/search-filter`, `feature/ai-suggest`, `feature/map-ui`
- 作業が終わったら `npm run build` が通ることを確認し、PR 経由で `main` にマージします。

### ファイル分担（コンフリクト防止）
スタイルは CSS Modules（コンポーネントごとの `.module.css`）で分離しています。担当以外のファイルを同時編集しないように進めます。

- **共通（変更時はチームで共有）**
  - `onsen/src/types/onsen.ts`（データ型定義）
  - `onsen/src/App.tsx` / `App.module.css`（画面全体の繋ぎ込み）
  - `onsen/src/components/Header.tsx` / `Header.module.css`
- **A担当（データ・DB・AIロジック）**
  - `onsen/src/data/onsenData.ts` / `onsenDirectory.ts` 等
  - `onsen/src/lib/onsenRepository.ts` / `onsenMapper.ts` / `supabaseClient.ts`
  - `onsen/src/lib/suggestOnsen.ts`
  - `onsen/server/`
  - `onsen/supabase/`
- **B担当（左カラム：検索・AI相談UI）**
  - `onsen/src/components/SearchPanel.tsx` / `SearchPanel.module.css`
  - `onsen/src/components/AiConsultPanel.tsx` / `AiConsultPanel.module.css`
- **C担当（右カラム：地図・施設詳細UI）**
  - `onsen/src/components/TokachiMap.tsx` / `TokachiMap.module.css`
  - `onsen/src/components/OnsenDetail.tsx` / `OnsenDetail.module.css`
