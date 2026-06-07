# Phase 1 統合テスト結果

実施日: 2026-06-07

## 結果

| 項目 | 結果 | 詳細 |
| --- | --- | --- |
| Production build | PASS | TypeScript、Vite、PWA build成功 |
| ESLint | PASS | エラー0件 |
| 開発サーバー起動 | PASS | `http://127.0.0.1:5176/` がHTTP 200 |
| Supabase一覧取得 | PASS | 21:10 JSTにanonキーで再確認、実データ0件 |
| Supabase新規登録 | PASS | RLS policy適用後、food_itemsとstock_batchesへのINSERT成功 |
| Supabase編集 | FAIL | food_itemsのUPDATEトリガーが存在しないupdated_at列を参照してHTTP 400 |
| Supabase消費 | 未完了 | food_items編集失敗後に試験停止 |
| Supabase削除 | PASS | テストfood_items削除とstock_batchesのcascade削除成功 |
| Home → Register → Edit → Home | 未完了 | Playwright ChromiumのOS共有ライブラリ不足 |
| 検索フォーム | 未完了 | 同上 |
| 入力エラー表示 | 未完了 | 同上 |
| ネットワークエラー表示 | 未完了 | 同上 |
| スクリーンショット | 未完了 | ブラウザ起動不能のため0枚 |

未完了項目数: 5

再検証コマンド:

```text
npm run build                PASS
npm run lint                 PASS
npm run dev -- --host 127.0.0.1 --port 5176
curl http://127.0.0.1:5176/  HTTP 200
npm run test:integration:db  FAIL (HTTP 400: updated_at列不足)
```

## 発見した不具合

RLS policy適用後、anonロールでfood_itemsとstock_batchesへのINSERTおよび
DELETEは成功しました。一方、実環境のfood_itemsにはupdated_at列がなく、
既存のUPDATEトリガーが次のエラーで失敗します。

```text
HTTP 400
record "new" has no field "updated_at"
```

既存テーブルへ列とトリガーを冪等に補修する次のmigrationを追加しました。

```text
supabase/migrations/20260607000004_repair_updated_at_columns.sql
```

Supabase SQL Editorでこのmigrationを適用した後、次を再実行してください。

```bash
npm run test:integration:db
npm run test:integration:e2e
```

## ブラウザ実行環境

Playwright Chromiumはインストール済みですが、20:14 JSTの起動確認でも
最初の必須共有ライブラリ `libnspr4.so` が見つからず終了しました。
テストスクリプト自体は
`scripts/integration-test.mjs` に追加済みです。OS依存を用意した環境で、全画面フロー、
検索、登録、編集、消費、削除、ネットワークエラーと6枚の画像を自動検証します。
