# Supabase セットアップガイド

## 概要
このガイドでは、Supabase データベースに `food_items` と `stock_batches` テーブルを作成する手順を説明します。

## 前提条件
- Supabase アカウントを持っている
- プロジェクトが作成されている
- `.env.local` に `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` が設定されている

## セットアップ手順

### 1. Supabase 管理画面を開く

1. [Supabase Dashboard](https://app.supabase.com) にアクセス
2. プロジェクトを選択
3. 左側のメニューから **SQL Editor** をクリック

### 2. Migration 1: food_items テーブルを作成

1. SQL Editor で新しいクエリを作成
2. 以下の SQL をコピーして貼り付け：

```sql
CREATE TABLE IF NOT EXISTS food_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  unit VARCHAR(50),
  memo TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_food_items_category ON food_items(category);

CREATE OR REPLACE FUNCTION update_food_items_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_food_items_updated_at
  BEFORE UPDATE ON food_items
  FOR EACH ROW
  EXECUTE FUNCTION update_food_items_updated_at();
```

3. **RUN** ボタンをクリック
4. `> Success. No rows returned` と表示されることを確認

### 3. Migration 2: stock_batches テーブルを作成

1. 新しいクエリを作成
2. 以下の SQL をコピーして貼り付け：

```sql
CREATE TABLE IF NOT EXISTS stock_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  food_item_id UUID NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 0,
  expiry_date DATE,
  purchased_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CONSTRAINT fk_food_item FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_stock_batches_food_item_id ON stock_batches(food_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_batches_expiry_date ON stock_batches(expiry_date);

CREATE OR REPLACE FUNCTION update_stock_batches_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_stock_batches_updated_at
  BEFORE UPDATE ON stock_batches
  FOR EACH ROW
  EXECUTE FUNCTION update_stock_batches_updated_at();
```

3. **RUN** ボタンをクリック
4. `> Success. No rows returned` と表示されることを確認

### 4. Migration 3: Phase 1 用アクセス方針を作成

Phase 1 はログイン機能を持たず、ブラウザから anon キーで読み書きします。
SQL Editor で次のファイルを実行してください。

```text
supabase/migrations/20260607000003_add_phase1_anon_policies.sql
```

この方針は anon ロールへ両テーブルの CRUD を許可します。認証機能を追加する際は、
ユーザーごとのデータだけを操作できる RLS 方針へ置き換えてください。

### 5. テーブルが作成されたことを確認

1. SQL Editor の左側 **Tables** セクションに以下が表示されていることを確認：
   - `food_items`
   - `stock_batches`

### 6. アプリを起動してテスト

```bash
cd /home/mawarusuzuki/food_inventory
npm run dev
```

ブラウザで `http://localhost:5173` を開き、以下を確認：
- データ取得エラーが表示されていないか
- 設定画面で Supabase 接続確認が成功するか

## トラブルシューティング

### エラー: "Relation already exists"
- テーブルが既に作成されている場合、`CREATE TABLE IF NOT EXISTS` で無視されます
- 削除する必要がある場合は、以下で削除可能：

```sql
DROP TABLE IF EXISTS stock_batches CASCADE;
DROP TABLE IF EXISTS food_items CASCADE;
```

### エラー: "Permission denied"
- Migration 3 が適用済みか確認してください
- Supabase の **Authentication** → **Policies** で両テーブルの
  `phase1_anon_*` policy を確認してください
- RLS 自体は無効にせず、必要な操作だけをpolicyで許可してください

## 完了確認

✅ テーブルが作成された
✅ アプリが起動できた
✅ データ取得エラーが消えた

すべて完了したら、完了報告を作成してください。
