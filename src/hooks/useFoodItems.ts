import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { getCachedItems, setCacheItems } from '../lib/cache'
import type { FoodItem, StockBatch, FoodItemWithStock } from '../types'

// 食材と在庫バッチを取得し、期限の近い順に並べて返す
async function loadItems(): Promise<FoodItemWithStock[]> {
  const { data: foodItems, error: foodError } = await supabase
    .from('food_items')
    .select('*')
    .order('created_at', { ascending: false })
  if (foodError) throw new Error('食材リスト取得失敗（Supabase接続確認）')

  const { data: batches, error: batchError } = await supabase
    .from('stock_batches')
    .select('*')
    .gt('quantity', 0)
  if (batchError) throw new Error('在庫バッチ取得失敗（Supabase接続確認）')

  const merged: FoodItemWithStock[] = (foodItems as FoodItem[]).map((item) => {
    const itemBatches = (batches as StockBatch[]).filter(
      (b) => b.food_item_id === item.id
    )
    const total = itemBatches.reduce((sum, b) => sum + b.quantity, 0)
    const expiries = itemBatches
      .map((b) => b.expiry_date)
      .filter((d): d is string => d !== null)
      .sort()
    return {
      ...item,
      batches: itemBatches,
      total_quantity: total,
      nearest_expiry: expiries[0] ?? null,
    }
  })

  merged.sort((a, b) => {
    if (!a.nearest_expiry && !b.nearest_expiry) return 0
    if (!a.nearest_expiry) return 1
    if (!b.nearest_expiry) return -1
    return a.nearest_expiry.localeCompare(b.nearest_expiry)
  })
  return merged
}

export function useFoodItems() {
  // キャッシュがあれば最初からそれを表示し、裏で最新データを取りに行く
  const [items, setItems] = useState<FoodItemWithStock[]>(() => getCachedItems() ?? [])
  const [loading, setLoading] = useState(() => getCachedItems() === null)
  const [error, setError] = useState<string | null>(null)

  const applyItems = useCallback((merged: FoodItemWithStock[]) => {
    setItems(merged)
    setError(null)
    setCacheItems(merged)
    setLoading(false)
  }, [])

  const applyError = useCallback((e: unknown) => {
    const cached = getCachedItems()
    if (cached) {
      setItems(cached)
      setError('オフライン: キャッシュデータを表示中')
    } else {
      setError(e instanceof Error ? e.message : 'データ取得に失敗しました')
    }
    console.error(e)
    setLoading(false)
  }, [])

  const refetch = useCallback(async () => {
    try {
      applyItems(await loadItems())
    } catch (e) {
      applyError(e)
    }
  }, [applyItems, applyError])

  useEffect(() => {
    let active = true
    loadItems().then(
      (merged) => { if (active) applyItems(merged) },
      (e: unknown) => { if (active) applyError(e) },
    )
    return () => {
      active = false
    }
  }, [applyItems, applyError])

  return { items, loading, error, refetch }
}

export async function saveFoodItem(
  item: Omit<FoodItem, 'id' | 'created_at'>,
  id?: string
): Promise<FoodItem> {
  if (id) {
    const { data, error } = await supabase
      .from('food_items')
      .update(item)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as FoodItem
  } else {
    const { data, error } = await supabase
      .from('food_items')
      .insert(item)
      .select()
      .single()
    if (error) throw error
    return data as FoodItem
  }
}

export async function saveStockBatch(
  batch: Omit<StockBatch, 'id'>,
  id?: string
): Promise<StockBatch> {
  if (id) {
    const { data, error } = await supabase
      .from('stock_batches')
      .update(batch)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as StockBatch
  } else {
    const { data, error } = await supabase
      .from('stock_batches')
      .insert(batch)
      .select()
      .single()
    if (error) throw error
    return data as StockBatch
  }
}

// 賞味期限だけを更新する（数量など他の項目は上書きしない）。null は「期限なし」
export async function updateBatchExpiry(
  id: string,
  expiryDate: string | null
): Promise<StockBatch> {
  const { data, error } = await supabase
    .from('stock_batches')
    .update({ expiry_date: expiryDate })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data as StockBatch
}

export async function consume(foodItemId: string, amount: number): Promise<void> {
  const { data: batches, error } = await supabase
    .from('stock_batches')
    .select('*')
    .eq('food_item_id', foodItemId)
    .gt('quantity', 0)
    .order('expiry_date', { ascending: true, nullsFirst: false })
  if (error) throw error

  let remaining = amount
  for (const batch of batches as StockBatch[]) {
    if (remaining <= 0) break
    const deduct = Math.min(batch.quantity, remaining)
    const { error: updateError } = await supabase
      .from('stock_batches')
      .update({ quantity: batch.quantity - deduct })
      .eq('id', batch.id)
    if (updateError) throw updateError
    remaining -= deduct
  }
}

export async function deleteFoodItem(id: string): Promise<void> {
  const { error } = await supabase.from('food_items').delete().eq('id', id)
  if (error) throw error
}

export async function deleteBatch(id: string): Promise<void> {
  const { error } = await supabase.from('stock_batches').delete().eq('id', id)
  if (error) throw error
}
