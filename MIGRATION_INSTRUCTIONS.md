# 🚀 Supabase マイグレーション実行手順

## 現在の状態
- ✅ .env.local は修正済み（VITE_SUPABASE_URL の末尾の / を削除）
- ✅ `food_items` と `stock_batches` は作成済み（一覧取得で確認）
- ✅ **Phase 1用anon CRUD policyは適用済み（INSERT成功で確認）**
- ❌ **既存テーブルに `updated_at` がなく、UPDATEトリガーがHTTP 400になる**
- ❌ **受入前提のテストデータ3件が未登録です**

## ✅ 必要な作業

### 方法 A: Supabase SQL エディタを使用（推奨・最も簡単）

1. [Supabase Dashboard](https://app.supabase.com) にアクセス
2. プロジェクト選択 → 左メニューの **SQL Editor** をクリック
3. `supabase/migrations/20260607000004_repair_updated_at_columns.sql` の内容を実行

> 詳細は `docs/SETUP_SUPABASE.md` を参照

### 方法 B: PostgreSQL クライアント（高度）

```bash
# Supabase の Connection String を使用
psql "postgres://[user]:[password]@[host]/postgres" -f supabase/migrations/20260606000001_create_food_items_table.sql
psql "postgres://[user]:[password]@[host]/postgres" -f supabase/migrations/20260606000002_create_stock_batches_table.sql
psql "postgres://[user]:[password]@[host]/postgres" -f supabase/migrations/20260607000003_add_phase1_anon_policies.sql
psql "postgres://[user]:[password]@[host]/postgres" -f supabase/migrations/20260607000004_repair_updated_at_columns.sql
```

## 🧪 テスト方法

マイグレーション実行後：

```bash
npm run test:integration:db
npm run dev
npm run test:integration:e2e
```

ブラウザで `http://localhost:5173` を開き、以下を確認：
- ページが正常に読み込まれているか
- コンソールにエラーがないか
- 設定画面で Supabase 接続が確認できるか

## ✨ 完了後

すべてが動作したら、以下を実行：

```bash
echo "cmd_food_setup_001: Supabase テーブル作成完了" > MIGRATION_COMPLETE.txt
```

その後、完了報告を作成してください。
