export type FoodItem = {
  id: string
  name: string
  category: string | null
  unit: string
  memo: string | null
  created_at: string
}

export type StockBatch = {
  id: string
  food_item_id: string
  quantity: number
  expiry_date: string | null
  purchased_at: string
}

export type FoodItemWithStock = FoodItem & {
  batches: StockBatch[]
  total_quantity: number
  nearest_expiry: string | null
}
