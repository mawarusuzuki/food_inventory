import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import FoodList from '../components/FoodList'
import SearchForm from '../components/SearchForm'
import { consume, useFoodItems } from '../hooks/useFoodItems'
import type { FoodItemWithStock } from '../types'

function daysUntil(date: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(`${date}T00:00:00`)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

// 重さ・容量で量る単位かどうか
function isMeasured(unit: string): boolean {
  return unit === 'g' || unit === 'ml'
}

// 消費ダイアログのワンタップ候補。g・ml は料理で使う量、それ以外は個数に合わせる
function quickAmounts(unit: string): number[] {
  return isMeasured(unit) ? [50, 100, 200] : [1, 2, 5]
}

type ConsumeDialogProps = {
  item: FoodItemWithStock
  onClose: () => void
  onDone: () => Promise<void>
}

function ConsumeDialog({ item, onClose, onDone }: ConsumeDialogProps) {
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const selectAmount = (quantity: number) => {
    setAmount(String(quantity))
    setError('')
  }

  const handleSubmit = async () => {
    const quantity = Number(amount)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError('正の数を入力してください')
      return
    }
    if (quantity > item.total_quantity) {
      setError('在庫より多い量は消費できません')
      return
    }

    setSaving(true)
    setError('')
    try {
      await consume(item.id, quantity)
      await onDone()
    } catch (cause) {
      console.error(cause)
      setError('消費量の保存に失敗しました。接続を確認して再度お試しください。')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-end justify-center z-50"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-2xl w-full max-w-lg px-5 pt-5 safe-bottom"
        role="dialog"
        aria-modal="true"
        aria-labelledby="consume-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="consume-title" className="text-lg font-semibold mb-1">
          {item.name} を消費
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          現在 {item.total_quantity} {item.unit}
        </p>
        <div className="flex gap-2 mb-2">
          {quickAmounts(item.unit).map((quantity) => (
            <button
              key={quantity}
              type="button"
              className="flex-1 min-h-11 border rounded-lg text-base"
              onClick={() => selectAmount(quantity)}
            >
              -{quantity}
            </button>
          ))}
          {isMeasured(item.unit) && (
            <button
              type="button"
              className="flex-1 min-h-11 border rounded-lg text-base"
              onClick={() => selectAmount(item.total_quantity)}
            >
              全部
            </button>
          )}
        </div>
        <label className="sr-only" htmlFor="consume-amount">
          消費数量
        </label>
        <input
          id="consume-amount"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          className="w-full min-h-11 border rounded-lg px-3 py-2 mb-1"
          placeholder={`数量 (${item.unit})`}
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value)
            setError('')
          }}
        />
        {error && <p className="text-red-500 text-xs mb-2">{error}</p>}
        <div className="grid grid-cols-2 gap-2 mt-3">
          <button type="button" className="min-h-12 border rounded-lg py-3" onClick={onClose}>
            キャンセル
          </button>
          <button
            type="button"
            className="min-h-12 bg-green-600 text-white rounded-lg py-3 font-semibold disabled:opacity-50"
            onClick={handleSubmit}
            disabled={saving}
          >
            {saving ? '保存中…' : '消費する'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const { items, loading, error, refetch } = useFoodItems()
  const [search, setSearch] = useState('')
  const [consuming, setConsuming] = useState<FoodItemWithStock | null>(null)

  const warnDays = parseInt(localStorage.getItem('warnDays') ?? '3', 10)
  const showZero = localStorage.getItem('showZero') !== 'false'

  const normalizedSearch = search.trim().toLocaleLowerCase('ja')
  const filteredItems = useMemo(() => {
    return items
      .filter((item) => item.name.toLocaleLowerCase('ja').includes(normalizedSearch))
      .filter((item) => showZero || item.total_quantity > 0)
  }, [items, normalizedSearch, showZero])

  const urgentItems = filteredItems.filter(
    (item) =>
      item.nearest_expiry !== null &&
      daysUntil(item.nearest_expiry) <= warnDays,
  )

  const finishConsumption = async () => {
    await refetch()
    setConsuming(null)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-600 text-white pl-4 pr-1 py-1 flex items-center justify-between sticky top-0 z-10">
        <h1 className="text-lg font-bold">食材管理</h1>
        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="min-h-11 px-3 text-white/90 text-sm"
        >
          設定
        </button>
      </header>

      {/* 下側は右下の「+」ボタンに最後の食材が隠れないよう余白を空ける */}
      <main className="max-w-lg mx-auto px-4 pt-4 pb-28 space-y-4">
        <SearchForm value={search} onChange={setSearch} />

        {urgentItems.length > 0 && (
          <section className="bg-orange-50 border border-orange-200 rounded-xl p-3">
            <h2 className="text-sm font-semibold text-orange-700 mb-1">期限間近</h2>
            <div className="flex flex-wrap gap-2">
              {urgentItems.map((item) => (
                <span
                  key={item.id}
                  className="text-xs bg-white border border-orange-200 rounded-full px-2 py-0.5"
                >
                  {item.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {loading && <p className="text-center text-gray-400 py-8">読み込み中…</p>}
        {error && (
          <div className="text-center py-4">
            <p className="text-red-600">{error}。Supabaseの接続設定を確認してください。</p>
            <button type="button" className="text-green-700 underline mt-2" onClick={refetch}>
              再読み込み
            </button>
          </div>
        )}
        {!loading && !error && filteredItems.length === 0 && (
          <p className="text-center text-gray-400 py-8">
            {normalizedSearch ? '検索条件に一致する食材がありません' : '食材が登録されていません'}
          </p>
        )}

        {!loading && !error && (
          <FoodList
            items={filteredItems}
            onConsume={setConsuming}
            onEdit={(id) => navigate(`/item/${id}`)}
          />
        )}
      </main>

      <button
        type="button"
        aria-label="食材を追加"
        className="fixed fab-position bg-green-600 text-white rounded-full w-14 h-14 text-3xl shadow-lg flex items-center justify-center"
        onClick={() => navigate('/item/new')}
      >
        +
      </button>

      {consuming && (
        <ConsumeDialog
          item={consuming}
          onClose={() => setConsuming(null)}
          onDone={finishConsumption}
        />
      )}
    </div>
  )
}
