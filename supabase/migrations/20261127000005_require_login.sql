-- ログイン必須化：未ログイン（anon）からのデータ読み書きを禁止し、ログイン済みユーザーだけ許可する
-- 実行前に、Supabase の Authentication 設定で新規登録（Allow new users to sign up）をオフにしておくこと
-- （オフにしないと、誰でもアカウントを作ってデータにアクセスできてしまう）

DROP POLICY IF EXISTS "phase1_anon_food_items" ON food_items;
DROP POLICY IF EXISTS "phase1_anon_stock_batches" ON stock_batches;

DROP POLICY IF EXISTS "authenticated_food_items" ON food_items;
CREATE POLICY "authenticated_food_items"
  ON food_items
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated_stock_batches" ON stock_batches;
CREATE POLICY "authenticated_stock_batches"
  ON stock_batches
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

REVOKE SELECT, INSERT, UPDATE, DELETE ON food_items FROM anon;
REVOKE SELECT, INSERT, UPDATE, DELETE ON stock_batches FROM anon;

-- 自動停止防止（GitHub Actions）用。データには触れず、データベースが動いていることだけ確認する
CREATE OR REPLACE FUNCTION public.keepalive()
RETURNS integer
LANGUAGE sql
STABLE
AS $$ SELECT 1 $$;

GRANT EXECUTE ON FUNCTION public.keepalive() TO anon;
