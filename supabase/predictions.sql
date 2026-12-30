-- ===== 正解は一年後クイズ テーブル作成 =====
-- Supabase Dashboard → SQL Editor で実行してください
-- お笑い採点の表には触りません。何度実行しても問題ありません。

-- 1. 年ごとのクイズ（input: 予想を入力中 / open: 答え合わせ中 / closed: 終了）
CREATE TABLE IF NOT EXISTS prediction_years (
  year INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'input' CHECK (status IN ('input', 'open', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. 予想（1行 = 1つの答え）
CREATE TABLE IF NOT EXISTS prediction_answers (
  id TEXT PRIMARY KEY,
  year INTEGER NOT NULL REFERENCES prediction_years(year) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_key TEXT NOT NULL,
  text TEXT NOT NULL,
  result TEXT NOT NULL DEFAULT 'pending' CHECK (result IN ('pending', 'correct', 'wrong')),
  judged_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  judged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prediction_answers_year ON prediction_answers(year);

-- ===== 権限（家族のみが使うアプリなので、お笑い採点と同じく全員が読み書き可） =====
GRANT SELECT, INSERT, UPDATE, DELETE ON prediction_years, prediction_answers TO anon, authenticated;

ALTER TABLE prediction_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE prediction_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all for prediction_years" ON prediction_years;
DROP POLICY IF EXISTS "Allow all for prediction_answers" ON prediction_answers;
CREATE POLICY "Allow all for prediction_years" ON prediction_years FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for prediction_answers" ON prediction_answers FOR ALL USING (true) WITH CHECK (true);

-- ===== Realtime を有効化 =====
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['prediction_years', 'prediction_answers'] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

-- API に新しい表をすぐ認識させる
NOTIFY pgrst, 'reload schema';
