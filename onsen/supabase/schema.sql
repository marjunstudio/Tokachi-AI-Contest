-- とかちモール温泉ナビ (Supabase / PostgreSQL)
-- 最小構成（2テーブル: areas + onsens）

-- 1. エリアマスタ
CREATE TABLE IF NOT EXISTS areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,          -- 'obihiro', 'otofuke', 'makubetsu'
  name text NOT NULL UNIQUE,          -- '帯広', '音更', '幕別'
  display_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. 温泉施設テーブル
CREATE TABLE IF NOT EXISTS onsens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,          -- 既存互換ID: 'asahiyu', 'himawari' 等
  area_id uuid NOT NULL REFERENCES areas(id) ON DELETE RESTRICT,

  name text NOT NULL,
  short_name text NOT NULL,
  sub_area text NOT NULL,
  price_label text NOT NULL,          -- 例: '大人 500円前後'
  price_value integer NOT NULL CHECK (price_value >= 0),
  hours text NOT NULL,
  spring text NOT NULL,

  -- SVGマップ座標（0〜100）
  map_x numeric(5,2) NOT NULL,
  map_y numeric(5,2) NOT NULL,
  map_query text NOT NULL,

  -- 4つの指標 (1〜5)
  toromi smallint NOT NULL CHECK (toromi BETWEEN 1 AND 5),
  temp smallint NOT NULL CHECK (temp BETWEEN 1 AND 5),
  sauna smallint NOT NULL CHECK (sauna BETWEEN 1 AND 5),
  mania smallint NOT NULL CHECK (mania BETWEEN 1 AND 5),

  -- 条件フラグ（budget500 は price_value から自動算出して不整合を防止）
  is_budget_500 boolean GENERATED ALWAYS AS (price_value <= 550) STORED,
  is_morning boolean NOT NULL DEFAULT false,
  is_late_night boolean NOT NULL DEFAULT false,
  is_family_bath boolean NOT NULL DEFAULT false,

  -- 配列カラム（小規模運用向け。必要に応じて将来中間テーブルへ切り出し可能）
  tags text[] NOT NULL DEFAULT '{}',
  keywords text[] NOT NULL DEFAULT '{}',
  routine text[] NOT NULL DEFAULT '{}',

  maniac_fact text NOT NULL,
  after_combo text NOT NULL,
  reason_highlight text,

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
CREATE INDEX IF NOT EXISTS idx_onsens_area_published
  ON onsens (area_id, is_published);
CREATE INDEX IF NOT EXISTS idx_onsens_tags_gin
  ON onsens USING gin (tags);

-- RLS（公開読み取りのみ許可、書き込みは service_role のみ）
ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE onsens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "areas_public_read" ON areas;
CREATE POLICY "areas_public_read"
  ON areas FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "onsens_public_read" ON onsens;
CREATE POLICY "onsens_public_read"
  ON onsens FOR SELECT
  TO anon, authenticated
  USING (is_published = true);
