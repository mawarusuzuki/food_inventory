import { useState } from 'react'
import type { FoodItem, StockBatch } from '../types'
import { saveFoodItem, saveStockBatch, updateBatchExpiry, deleteBatch } from '../hooks/useFoodItems'

const CATEGORIES = ['野菜', '肉・魚', '乳製品', '調味料', '冷凍', 'その他']
const UNITS = ['g', 'ml', '個', '本', '袋', '枚', '缶']

function BatchRow({
  batch,
  unit,
  draftExpiry,
  saving,
  onEdit,
  onChangeExpiry,
  onSaveExpiry,
  onCancelEdit,
  onDelete,
}: {
  batch: StockBatch
  unit: string
  draftExpiry: string | null // 期限を編集中のときの入力値。null は編集していない状態
  saving: boolean
  onEdit: () => void
  onChangeExpiry: (value: string) => void
  onSaveExpiry: () => void
  onCancelEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="bg-gray-50 rounded-lg pl-3 pr-1 py-1 text-sm">
      <div className="flex items-center">
        <div className="flex-1 min-w-0 flex flex-wrap gap-x-2">
          <span className="font-medium">{batch.quantity} {unit}</span>
          <span className="text-gray-400">
            {batch.expiry_date ? `期限 ${batch.expiry_date}` : '期限なし'}
          </span>
          <span className="text-gray-400">購入 {batch.purchased_at.slice(0, 10)}</span>
        </div>
        {draftExpiry === null && (
          <button
            type="button"
            onClick={onEdit}
            disabled={saving}
            className="shrink-0 min-h-11 px-2 text-green-600 text-sm disabled:opacity-50"
          >
            期限変更
          </button>
        )}
        <button
          type="button"
          onClick={onDelete}
          disabled={saving}
          className="shrink-0 min-h-11 px-2 text-red-500 text-sm disabled:opacity-50"
        >
          削除
        </button>
      </div>

      {draftExpiry !== null && (
        <div className="space-y-2 pt-1 pb-2 pr-2">
          <label className="block text-xs text-gray-500" htmlFor={`expiry-${batch.id}`}>
            新しい賞味期限（空にすると期限なし）
          </label>
          <input
            id={`expiry-${batch.id}`}
            type="date"
            className="border rounded-lg px-3 py-2"
            value={draftExpiry}
            onChange={(e) => onChangeExpiry(e.target.value)}
          />
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={saving}
              className="min-h-11 border border-gray-300 text-gray-600 rounded-lg disabled:opacity-50"
            >
              やめる
            </button>
            <button
              type="button"
              onClick={() => onChangeExpiry('')}
              disabled={saving}
              className="min-h-11 border border-gray-300 text-gray-600 rounded-lg disabled:opacity-50"
            >
              空にする
            </button>
            <button
              type="button"
              onClick={onSaveExpiry}
              disabled={saving}
              className="min-h-11 bg-green-600 text-white rounded-lg font-medium disabled:opacity-50"
            >
              変更する
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export interface FoodFormProps {
  initialData?: {
    item: FoodItem
    batches: StockBatch[]
  }
  onSave: (saved: FoodItem, batchId?: string) => Promise<void>
  onDelete?: () => Promise<void>
  onCancel: () => void
  isNew: boolean
}

export default function FoodForm({
  initialData,
  onSave,
  onDelete,
  onCancel,
  isNew,
}: FoodFormProps) {
  const [name, setName] = useState(initialData?.item.name ?? '')
  const [category, setCategory] = useState(initialData?.item.category ?? '')
  const [unit, setUnit] = useState(initialData?.item.unit ?? 'g')
  const [memo, setMemo] = useState(initialData?.item.memo ?? '')
  const [batches, setBatches] = useState<StockBatch[]>(initialData?.batches ?? [])

  // 期限を編集中のバッチ（同時に編集できるのは1つ）
  const [editing, setEditing] = useState<{ id: string; expiry: string } | null>(null)

  const [batchQty, setBatchQty] = useState('')
  const [batchExpiry, setBatchExpiry] = useState('')
  const [batchDate, setBatchDate] = useState(new Date().toISOString().slice(0, 10))

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const addBatch = async (foodItemId: string) => {
    if (!initialData?.item.id) {
      setError('食材IDが見つかりません')
      return
    }
    const qty = parseFloat(batchQty)
    if (isNaN(qty) || qty <= 0) {
      setError('数量を正しく入力してください')
      return
    }
    try {
      const batch = await saveStockBatch({
        food_item_id: foodItemId,
        quantity: qty,
        expiry_date: batchExpiry || null,
        purchased_at: batchDate,
      })
      setBatches((prev) => [...prev, batch])
      setBatchQty('')
      setBatchExpiry('')
      setError('')
    } catch {
      setError('バッチの追加に失敗しました')
    }
  }

  const commitExpiry = async () => {
    if (!editing) return
    const updated = await updateBatchExpiry(editing.id, editing.expiry || null)
    setBatches((prev) => prev.map((b) => (b.id === updated.id ? updated : b)))
    setEditing(null)
  }

  const handleSaveExpiry = async () => {
    setSaving(true)
    setError('')
    try {
      await commitExpiry()
    } catch {
      setError('期限の変更に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteBatch = async (batchId: string) => {
    if (!confirm('このバッチを削除しますか？')) return
    try {
      await deleteBatch(batchId)
      setBatches((prev) => prev.filter((b) => b.id !== batchId))
      setEditing((prev) => (prev?.id === batchId ? null : prev))
    } catch {
      setError('バッチの削除に失敗しました')
    }
  }

  const handleSave = async () => {
    if (!name.trim()) {
      setError('食材名を入力してください')
      return
    }
    setSaving(true)
    setError('')
    try {
      // 「変更する」を押さずに保存した場合も、入力中の期限を反映する
      await commitExpiry()
      const saved = await saveFoodItem(
        { name: name.trim(), category: category || null, unit, memo: memo || null },
        isNew ? undefined : initialData?.item.id
      )

      if (isNew && batchQty) {
        const qty = parseFloat(batchQty)
        if (!isNaN(qty) && qty > 0) {
          const batchId = (await saveStockBatch({
            food_item_id: saved.id,
            quantity: qty,
            expiry_date: batchExpiry || null,
            purchased_at: batchDate,
          })).id
          await onSave(saved, batchId)
        } else {
          await onSave(saved)
        }
      } else {
        await onSave(saved)
      }
    } catch {
      setError('保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
      {error && <p className="text-red-500 text-sm">{error}</p>}

      {/* 食材情報 */}
      <section className="bg-white rounded-xl border p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-500">食材情報</h2>
        <div>
          <label className="block text-xs text-gray-500 mb-1">食材名 *</label>
          <input
            className="w-full border rounded-lg px-3 py-2 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例: 卵"
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1 min-w-0">
            <label className="block text-xs text-gray-500 mb-1">カテゴリ</label>
            <select
              className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">未設定</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="w-24 shrink-0">
            <label className="block text-xs text-gray-500 mb-1">単位</label>
            <select
              className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            >
              {UNITS.map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">メモ</label>
          <input
            className="w-full border rounded-lg px-3 py-2 text-sm"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="任意"
          />
        </div>
      </section>

      {/* 在庫バッチ */}
      <section className="bg-white rounded-xl border p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-500">在庫バッチ</h2>

        {batches.length > 0 && (
          <div className="space-y-2">
            {batches.map((b) => (
              <BatchRow
                key={b.id}
                batch={b}
                unit={unit}
                draftExpiry={editing?.id === b.id ? editing.expiry : null}
                saving={saving}
                onEdit={() => setEditing({ id: b.id, expiry: b.expiry_date ?? '' })}
                onChangeExpiry={(expiry) => setEditing({ id: b.id, expiry })}
                onSaveExpiry={() => void handleSaveExpiry()}
                onCancelEdit={() => setEditing(null)}
                onDelete={() => handleDeleteBatch(b.id)}
              />
            ))}
          </div>
        )}

        {/* 狭い画面でもはみ出さないよう、入力欄は2列のグリッドに並べ、追加ボタンは独立した行にする */}
        <div className="space-y-2 pt-1">
          <p className="text-xs text-gray-400">{isNew ? '初回の在庫' : 'バッチを追加'}</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2 min-w-0">
              <label className="block text-xs text-gray-400 mb-1" htmlFor="batch-qty">
                数量（{unit}）
              </label>
              <input
                id="batch-qty"
                type="number"
                inputMode="decimal"
                className="w-full min-h-11 border rounded-lg px-3 py-2"
                placeholder="例: 3"
                value={batchQty}
                onChange={(e) => setBatchQty(e.target.value)}
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs text-gray-400 mb-1" htmlFor="batch-expiry">
                賞味期限
              </label>
              <input
                id="batch-expiry"
                type="date"
                className="border rounded-lg px-3 py-2"
                value={batchExpiry}
                onChange={(e) => setBatchExpiry(e.target.value)}
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs text-gray-400 mb-1" htmlFor="batch-date">
                購入日
              </label>
              <input
                id="batch-date"
                type="date"
                className="border rounded-lg px-3 py-2"
                value={batchDate}
                onChange={(e) => setBatchDate(e.target.value)}
              />
            </div>
          </div>
          {!isNew && (
            <button
              type="button"
              className="w-full min-h-11 border border-green-600 text-green-600 rounded-lg px-4 py-2 text-sm font-medium"
              onClick={() => addBatch(initialData?.item.id || '')}
            >
              この在庫を追加
            </button>
          )}
        </div>
      </section>

      {/* 保存は1行まるごと、キャンセルと削除は下の行に並べる */}
      <div className="space-y-2 safe-bottom">
        <button
          type="button"
          className="w-full min-h-12 bg-green-600 text-white rounded-xl py-3 font-semibold disabled:opacity-50"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? '保存中…' : '保存する'}
        </button>
        <div className={`grid gap-2 ${onDelete && !isNew ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button
            type="button"
            className="min-h-12 border border-gray-300 text-gray-600 rounded-xl py-3 font-semibold"
            onClick={onCancel}
            disabled={saving}
          >
            キャンセル
          </button>
          {onDelete && !isNew && (
            <button
              type="button"
              className="min-h-12 border border-red-200 text-red-500 rounded-xl py-3 font-semibold"
              onClick={onDelete}
              disabled={saving}
            >
              削除
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
