import { useState } from 'react'
import type { FoodItem, StockBatch } from '../types'
import { saveFoodItem, saveStockBatch, deleteBatch } from '../hooks/useFoodItems'

const CATEGORIES = ['野菜', '肉・魚', '乳製品', '調味料', '冷凍', 'その他']
const UNITS = ['g', 'ml', '個', '本', '袋', '枚', '缶']

function BatchRow({
  batch,
  unit,
  onDelete,
}: {
  batch: StockBatch
  unit: string
  onDelete: () => void
}) {
  return (
    <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2 text-sm">
      <div className="flex-1">
        <span className="font-medium">{batch.quantity} {unit}</span>
        {batch.expiry_date && (
          <span className="text-gray-400 ml-2">期限 {batch.expiry_date}</span>
        )}
        <span className="text-gray-400 ml-2">購入 {batch.purchased_at}</span>
      </div>
      <button onClick={onDelete} className="text-red-400 text-xs">削除</button>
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

  const handleDeleteBatch = async (batchId: string) => {
    if (!confirm('このバッチを削除しますか？')) return
    try {
      await deleteBatch(batchId)
      setBatches((prev) => prev.filter((b) => b.id !== batchId))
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
          <div className="flex-1">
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
          <div className="w-28">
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
                onDelete={() => handleDeleteBatch(b.id)}
              />
            ))}
          </div>
        )}

        <div className="space-y-2 pt-1">
          <p className="text-xs text-gray-400">{isNew ? '初回の在庫' : 'バッチを追加'}</p>
          <div className="flex gap-2">
            <input
              type="number"
              className="flex-1 border rounded-lg px-3 py-2 text-sm"
              placeholder={`数量 (${unit})`}
              value={batchQty}
              onChange={(e) => setBatchQty(e.target.value)}
            />
            <div className="flex-1">
              <label className="block text-xs text-gray-400 mb-1">賞味期限</label>
              <input
                type="date"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={batchExpiry}
                onChange={(e) => setBatchExpiry(e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs text-gray-400 mb-1">購入日</label>
              <input
                type="date"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={batchDate}
                onChange={(e) => setBatchDate(e.target.value)}
              />
            </div>
            {!isNew && (
              <button
                className="border border-green-600 text-green-600 rounded-lg px-4 py-2 text-sm font-medium"
                onClick={() => addBatch(initialData?.item.id || '')}
              >
                追加
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="flex gap-2">
        <button
          className="flex-1 bg-green-600 text-white rounded-xl py-3 font-semibold disabled:opacity-50"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? '保存中…' : '保存する'}
        </button>
        <button
          className="flex-1 border border-gray-300 text-gray-600 rounded-xl py-3 font-semibold"
          onClick={onCancel}
          disabled={saving}
        >
          キャンセル
        </button>
        {onDelete && !isNew && (
          <button
            className="text-red-400 text-sm px-3 py-3 font-medium"
            onClick={onDelete}
            disabled={saving}
          >
            削除
          </button>
        )}
      </div>
    </div>
  )
}
