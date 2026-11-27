# 食材管理アプリ

冷蔵庫・食品庫の在庫と賞味期限を管理するスマホ向け Web アプリ（PWA）。

- 本番: https://food-inventory-bay.vercel.app （iPhone は Safari で開いて「ホーム画面に追加」）
- 構成: React + Vite + Tailwind CSS v4 / Supabase（データ・ログイン）/ Vercel（公開）

## 主な機能

- 食材ごとに在庫を「購入日・賞味期限・数量」のまとまり（バッチ）で管理
- 賞味期限が近い順に並べて、期限間近をハイライト（日数は設定で変更）
- 使った量を入力すると、期限の近いバッチから自動で減らす
- オフライン時は直近のデータ（5分以内のキャッシュ）を表示

## ログイン

- メールアドレス＋パスワード。端末ごとに最初の1回だけ（セッションは自動更新）
- 新規登録はオフ。アカウントの追加は Supabase 管理画面の Authentication → Users → Add user（Auto Confirm User にチェック）
- データはログイン済みユーザー全員で共有（家族で同じ在庫を見る想定）

## 公開の流れ

`main` に push すると Vercel が自動で本番に反映する。

## データベース

`supabase/migrations/` の SQL を番号順に、Supabase の SQL Editor で実行して作成した。

| ファイル | 内容 |
|---|---|
| `20260606000001_create_food_items_table.sql` | 食材テーブル |
| `20260606000002_create_stock_batches_table.sql` | 在庫バッチテーブル |
| `20260607000003_add_phase1_anon_policies.sql` | 初期のアクセス許可（ログインなし時代。000005 で置き換え済み） |
| `20260607000004_repair_updated_at_columns.sql` | 更新日時の列を修復 |
| `20261127000005_require_login.sql` | ログイン必須化・keepalive 関数の追加 |

## 自動停止の防止

Supabase 無料プランは一定期間アクセスがないと停止するため、GitHub Actions（`.github/workflows/supabase-keepalive.yml`）が3日おきに `keepalive` 関数を呼ぶ。
必要な Secrets: `SUPABASE_URL` / `SUPABASE_ANON_KEY`

## 手元で動かす

```bash
cp .env.example .env.local   # VITE_SUPABASE_URL と VITE_SUPABASE_ANON_KEY を設定
npm ci
npm run dev
```
