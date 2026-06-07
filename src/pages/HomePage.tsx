import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFoodItems, consume } from '../hooks/useFoodItems'
import type { FoodItemWithStock } from '../types'

const EXPIRY_WARN_DAYS = 3

function daysUntil(dateStr: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr)
  return Math.ceil((target.getTime() - today.getTime()) / 86400000)
}

function ExpiryBadge({ date }: { date: string | null }) {
  if (!date) return null
  const days = daysUntil(date)
  if (days < 0)
    return <span className="text-xs text-white bg-red-500 rounded px-1">期限切れ</span>
  if (days <= EXPIRY_WARN_DAYS)
    return (
      <span className="text-xs text-white bg-orange-400 rounded px-1">
        {days === 0 ? '今日まで' : `あと${days}日`}
      </span>
    )
  return <span className="text-xs text-gray-400">{date}</span>
}

function ConsumeDialog({
  item,
  onClose,
  onDone,
}: {
  item: FoodItemWithStock
  onClose: () => void
  onDone: () => void
}) {
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const handleSubmit = async () => {
    const n = parseFloat(amount)
    if (isNaN(n) || n <= 0) { setErr('正の数を入力してください'); return }
    if (n > item.total_quantity) { setErr('在庫より多い量は消費できません'); return }
    setSaving(true)
    try {
      await consume(item.id, n)
      onDone()
    } catch {
      setErr('保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-t-2xl w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-1">{item.name} を消費</h2>
        <p className="text-sm text-gray-500 mb-4">
          現在 {item.total_quantity} {item.unit}
        </p>
        <div className="flex gap-2 mb-2">
          {[1, 2, 5].map((n) => (
            <button
              key={n}
              className="flex-1 border rounded-lg py-2 text-sm"
              onClick={() => setAmount(String(n))}
            >
              -{n}
            </button>
          ))}
        </div>
        <input
          type="number"
          className="w-full border rounded-lg px-3 py-2 text-sm mb-1"
          placeholder={`数量 (${item.unit})`}
          value={amount}
          onChange={(e) => { setAmount(e.target.value); setErr('') }}
        />
        {err && <p className="text-red-500 text-xs mb-2">{err}</p>}
        <button
          className="w-full bg-green-600 text-white rounded-lg py-3 font-semibold mt-2 disabled:opacity-50"
          onClick={handleSubmit}
          disabled={saving}
        >
          {saving ? '保存中…' : '消費する'}
        </button>
      </div>
    </div>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const { items, loading, error, refetch } = useFoodItems()
  const [search, setSearch] = useState('')
  const [consuming, setConsuming] = useState<FoodItemWithStock | null>(null)

  const filtered = items.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase())
  )

  const urgent = filtered.filter(
    (i) => i.nearest_expiry && daysUntil(i.nearest_expiry) <= EXPIRY_WARN_DAYS
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-green-600 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <h1 className="text-lg font-bold">食材管理</h1>
        <button onClick={() => navigate('/settings')} className="text-white/80 text-sm">
          設定
        </button>
      </header>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Search */}
        <input
          type="search"
          className="w-full border rounded-xl px-4 py-2 bg-white text-sm"
          placeholder="食材を検索…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* Urgent */}
        {urgent.length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-3">
            <p className="text-sm font-semibold text-orange-700 mb-1">⚠️ 期限間近</p>
            <div className="flex flex-wrap gap-2">
              {urgent.map((i) => (
                <span key={i.id} className="text-xs bg-white border border-orange-200 rounded-full px-2 py-0.5">
                  {i.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* List */}
        {loading && <p className="text-center text-gray-400 py-8">読み込み中…</p>}
        {error && <p className="text-center text-red-500 py-4">{error}</p>}
        {!loading && filtered.length === 0 && (
          <p className="text-center text-gray-400 py-8">食材が登録されていません</p>
        )}

        <div className="space-y-2">
          {filtered.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border px-4 py-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{item.name}</span>
                  {item.category && (
                    <span className="text-xs text-gray-400 bg-gray-100 rounded px-1">{item.category}</span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-sm text-gray-600">
                    {item.total_quantity} {item.unit}
                  </span>
                  <ExpiryBadge date={item.nearest_expiry} />
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  className="text-green-600 border border-green-600 rounded-lg px-3 py-1 text-sm font-medium"
                  onClick={() => setConsuming(item)}
                >
                  消費
                </button>
                <button
                  className="text-gray-400 border rounded-lg px-2 py-1 text-sm"
                  onClick={() => navigate(`/item/${item.id}`)}
                >
                  編集
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FAB */}
      <button
        className="fixed bottom-6 right-6 bg-green-600 text-white rounded-full w-14 h-14 text-3xl shadow-lg flex items-center justify-center"
        onClick={() => navigate('/item/new')}
      >
        +
      </button>

      {/* Consume dialog */}
      {consuming && (
        <ConsumeDialog
          item={consuming}
          onClose={() => setConsuming(null)}
          onDone={() => { setConsuming(null); refetch() }}
        />
      )}
    </div>
  )
}
