-- とかちモール温泉ナビ (Supabase / PostgreSQL)
-- 最小構成（2テーブル: areas + onsens / main の最新 Onsen 型対応）
-- ※ 旧スキーマから作り直す場合もそのまま再実行できるよう DROP を先頭に配置

DROP TABLE IF EXISTS onsens CASCADE;
DROP TABLE IF EXISTS areas CASCADE;

-- 1. エリアマスタ（十勝19市町村）
CREATE TABLE areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  display_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. 温泉施設テーブル
CREATE TABLE onsens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  area_id uuid NOT NULL REFERENCES areas(id) ON DELETE RESTRICT,

  name text NOT NULL,
  short_name text NOT NULL,
  sub_area text NOT NULL,

  -- 料金構造体（Admission ユニオン型を欠損なく保持）
  admission jsonb NOT NULL,
  hours text NOT NULL,
  hours_source_url text,

  -- 実緯度経度（LatLng）
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,

  access text NOT NULL CHECK (
    access IN ('日帰り入浴', '宿泊者向け', '季節営業', '足湯', '利用条件は要確認')
  ),
  source_url text NOT NULL,
  map_query text NOT NULL,

  -- 4つの指標 (1〜5 / 未評価施設は NULL)
  toromi smallint CHECK (toromi BETWEEN 1 AND 5),
  temp smallint CHECK (temp BETWEEN 1 AND 5),
  sauna smallint CHECK (sauna BETWEEN 1 AND 5),
  mania smallint CHECK (mania BETWEEN 1 AND 5),

  -- 条件フラグ
  is_morning boolean NOT NULL DEFAULT false,
  is_late_night boolean NOT NULL DEFAULT false,
  is_family_bath boolean NOT NULL DEFAULT false,
  -- 泊まれる施設か（日帰り入浴もできるホテルを含む。AI 提案の泊まりの相談で使う）
  is_lodging boolean NOT NULL DEFAULT false,

  -- 配列カラム
  tags text[] NOT NULL DEFAULT '{}',
  keywords text[] NOT NULL DEFAULT '{}',
  routine text[] NOT NULL DEFAULT '{}',

  maniac_fact text NOT NULL DEFAULT '',
  after_combo text NOT NULL DEFAULT '',

  display_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- updated_at 自動更新トリガー
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_onsens_updated_at ON onsens;
CREATE TRIGGER trg_onsens_updated_at
  BEFORE UPDATE ON onsens
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- インデックス（PostgreSQLはFKに自動で貼らないため明示）
CREATE INDEX idx_onsens_area_published
  ON onsens (area_id, is_published);
CREATE INDEX idx_onsens_display_order
  ON onsens (display_order);
CREATE INDEX idx_onsens_tags_gin
  ON onsens USING gin (tags);

-- RLS（公開読み取りのみ許可、書き込みは service_role のみ）
ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE onsens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "areas_public_read"
  ON areas FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "onsens_public_read"
  ON onsens FOR SELECT
  TO anon, authenticated
  USING (is_published = true);
