# 十勝AIアプリコンテスト2026（Tokachi-AI-Contest）

十勝の暮らしに根ざしたAIアプリ開発コンテスト向けのワークスペースです。

## ディレクトリ構成

- `onsen/` — **とかちモール温泉ナビ**（Vite + React + TypeScript）
  - `onsen/SPEC.md` — 機能設計・UI方針の仕様書
  - `onsen/src/` — アプリケーション本体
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

### 3. ローカル開発サーバーの起動
```sh
npm run dev
```
ターミナルに表示される URL（通常 `http://localhost:5173`）をブラウザで開きます。

### 4. 型チェック・本番ビルドの確認
コミットやプルリクエストの前に、型エラーがないか確認します。
```sh
npm run build
```

---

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
- **A担当（データ・AI・天気ロジック）**
  - `onsen/src/data/onsenData.ts`
  - `onsen/src/lib/onsenRepository.ts`
  - `onsen/src/lib/suggestOnsen.ts`
  - `onsen/src/lib/weather.ts`
- **B担当（左カラム：検索・AI相談UI）**
  - `onsen/src/components/SearchPanel.tsx` / `SearchPanel.module.css`
  - `onsen/src/components/AiConsultPanel.tsx` / `AiConsultPanel.module.css`
- **C担当（右カラム：地図・施設詳細UI）**
  - `onsen/src/components/TokachiMap.tsx` / `TokachiMap.module.css`
  - `onsen/src/components/OnsenDetail.tsx` / `OnsenDetail.module.css`
