import type { FoodItemWithStock } from '../types'

const EXPIRY_WARN_DAYS = 3

function daysUntil(date: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(`${date}T00:00:00`)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

function ExpiryBadge({ date }: { date: string | null }) {
  if (!date) return <span className="text-xs text-gray-400">期限なし</span>

  const days = daysUntil(date)
  if (days < 0) {
    return <span className="text-xs text-white bg-red-500 rounded px-1">期限切れ</span>
  }
  if (days <= EXPIRY_WARN_DAYS) {
    return (
      <span className="text-xs text-white bg-orange-400 rounded px-1">
        {days === 0 ? '今日まで' : `あと${days}日`}
      </span>
    )
  }
  return <span className="text-xs text-gray-400">期限 {date}</span>
}

type FoodListProps = {
  items: FoodItemWithStock[]
  onConsume: (item: FoodItemWithStock) => void
  onEdit: (id: string) => void
}

export default function FoodList({ items, onConsume, onEdit }: FoodListProps) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <article
          key={item.id}
          className="bg-white rounded-xl border px-4 py-3 flex items-center gap-3"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-medium break-all">{item.name}</h2>
              {item.category && (
                <span className="text-xs text-gray-400 bg-gray-100 rounded px-1">
                  {item.category}
                </span>
              )}
            </div>
            <div className="flex items-center gap-x-2 gap-y-1 mt-0.5 flex-wrap">
              <span className="text-sm text-gray-600">
                合計 {item.total_quantity} {item.unit}
              </span>
              <ExpiryBadge date={item.nearest_expiry} />
            </div>
          </div>
          {/* 指で押しやすいよう、ボタンは高さ44px以上にする */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              className="min-h-11 min-w-14 text-green-600 border border-green-600 rounded-lg px-3 text-sm font-medium disabled:opacity-40"
              onClick={() => onConsume(item)}
              disabled={item.total_quantity <= 0}
            >
              消費
            </button>
            <button
              type="button"
              className="min-h-11 min-w-14 text-gray-500 border rounded-lg px-3 text-sm"
              onClick={() => onEdit(item.id)}
            >
              編集
            </button>
          </div>
        </article>
      ))}
    </div>
  )
}
