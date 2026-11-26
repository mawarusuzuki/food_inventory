import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import FoodForm from '../components/FoodForm'
import { deleteFoodItem } from '../hooks/useFoodItems'
import type { FoodItem, StockBatch } from '../types'

export default function Edit() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const [item, setItem] = useState<FoodItem | null>(null)
  const [batches, setBatches] = useState<StockBatch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      if (!id) {
        navigate('/')
        return
      }
      try {
        const { data: foodItem, error: itemError } = await supabase
          .from('food_items')
          .select('*')
          .eq('id', id)
          .single()

        if (itemError || !foodItem) {
          navigate('/')
          return
        }

        setItem(foodItem as FoodItem)

        const { data: batchData, error: batchError } = await supabase
          .from('stock_batches')
          .select('*')
          .eq('food_item_id', id)
          .order('expiry_date', { ascending: true, nullsFirst: false })

        if (!batchError) {
          setBatches((batchData as StockBatch[]) ?? [])
        }
      } catch (e) {
        setError('データの読み込みに失敗しました')
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, navigate])

  const handleSave = async () => {
    navigate('/')
  }

  const handleCancel = () => {
    navigate('/')
  }

  const handleDelete = async () => {
    if (!item || !confirm(`「${item.name}」を削除しますか？在庫バッチも全て削除されます。`)) return
    try {
      await deleteFoodItem(item.id)
      navigate('/')
    } catch {
      setError('削除に失敗しました')
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen text-gray-400">読み込み中…</div>
  }

  if (!item) {
    return <div className="flex items-center justify-center min-h-screen text-red-500">食材が見つかりません</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-1 py-1 flex items-center gap-1 sticky top-0 z-10">
        <button type="button" onClick={handleCancel} className="min-h-11 px-3 text-green-600 font-medium">← 戻る</button>
        <h1 className="flex-1 text-base font-semibold">食材を編集</h1>
      </header>

      {error && <div className="mx-4 mt-4 text-red-500 text-sm">{error}</div>}

      <FoodForm
        initialData={{ item, batches }}
        onSave={handleSave}
        onDelete={handleDelete}
        onCancel={handleCancel}
        isNew={false}
      />
    </div>
  )
}
