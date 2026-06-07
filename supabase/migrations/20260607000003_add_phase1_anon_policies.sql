-- Phase 1 has no user authentication, so the browser client uses the anon role.
-- Replace these policies with per-user policies before adding authentication.
ALTER TABLE food_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "phase1_anon_food_items" ON food_items;
CREATE POLICY "phase1_anon_food_items"
  ON food_items
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "phase1_anon_stock_batches" ON stock_batches;
CREATE POLICY "phase1_anon_stock_batches"
  ON stock_batches
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON food_items TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON stock_batches TO anon, authenticated;
