import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import {
  saveFoodItem,
  saveStockBatch,
  deleteFoodItem,
  deleteBatch,
} from '../hooks/useFoodItems'
import type { FoodItem, StockBatch } from '../types'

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

export default function ItemPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isNew = id === 'new'

  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [unit, setUnit] = useState('g')
  const [memo, setMemo] = useState('')
  const [batches, setBatches] = useState<StockBatch[]>([])

  const [batchQty, setBatchQty] = useState('')
  const [batchExpiry, setBatchExpiry] = useState('')
  const [batchDate, setBatchDate] = useState(new Date().toISOString().slice(0, 10))

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!isNew)

  useEffect(() => {
    if (isNew) return
    const load = async () => {
      const { data: item } = await supabase
        .from('food_items')
        .select('*')
        .eq('id', id)
        .single()
      if (!item) { navigate('/'); return }
      const fi = item as FoodItem
      setName(fi.name)
      setCategory(fi.category ?? '')
      setUnit(fi.unit)
      setMemo(fi.memo ?? '')

      const { data: bs } = await supabase
        .from('stock_batches')
        .select('*')
        .eq('food_item_id', id)
        .order('expiry_date', { ascending: true, nullsFirst: false })
      setBatches((bs as StockBatch[]) ?? [])
      setLoading(false)
    }
    load()
  }, [id, isNew, navigate])

  const addBatch = async () => {
    const qty = parseFloat(batchQty)
    if (isNaN(qty) || qty <= 0) { setError('数量を正しく入力してください'); return }
    if (!id || isNew) { setError('先に食材を保存してください'); return }
    try {
      const batch = await saveStockBatch({
        food_item_id: id,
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
    await deleteBatch(batchId)
    setBatches((prev) => prev.filter((b) => b.id !== batchId))
  }

  const handleSave = async () => {
    if (!name.trim()) { setError('食材名を入力してください'); return }
    setSaving(true)
    setError('')
    try {
      const saved = await saveFoodItem(
        { name: name.trim(), category: category || null, unit, memo: memo || null },
        isNew ? undefined : id
      )

      // 新規 && バッチ入力があれば保存
      if (isNew && batchQty) {
        const qty = parseFloat(batchQty)
        if (!isNaN(qty) && qty > 0) {
          await saveStockBatch({
            food_item_id: saved.id,
            quantity: qty,
            expiry_date: batchExpiry || null,
            purchased_at: batchDate,
          })
        }
      }
      navigate('/')
    } catch {
      setError('保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`「${name}」を削除しますか？在庫バッチも全て削除されます。`)) return
    await deleteFoodItem(id!)
    navigate('/')
  }

  if (loading) return <div className="flex items-center justify-center min-h-screen text-gray-400">読み込み中…</div>

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <button onClick={() => navigate('/')} className="text-green-600 font-medium">← 戻る</button>
        <h1 className="flex-1 text-base font-semibold">{isNew ? '食材を追加' : '食材を編集'}</h1>
        {!isNew && (
          <button onClick={handleDelete} className="text-red-400 text-sm">削除</button>
        )}
      </header>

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
              <input
                type="date"
                className="flex-1 border rounded-lg px-3 py-2 text-sm"
                placeholder="賞味期限"
                value={batchExpiry}
                onChange={(e) => setBatchExpiry(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <input
                type="date"
                className="flex-1 border rounded-lg px-3 py-2 text-sm"
                value={batchDate}
                onChange={(e) => setBatchDate(e.target.value)}
              />
              {!isNew && (
                <button
                  className="border border-green-600 text-green-600 rounded-lg px-4 py-2 text-sm font-medium"
                  onClick={addBatch}
                >
                  追加
                </button>
              )}
            </div>
          </div>
        </section>

        <button
          className="w-full bg-green-600 text-white rounded-xl py-3 font-semibold disabled:opacity-50"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? '保存中…' : '保存する'}
        </button>
      </div>
    </div>
  )
}
