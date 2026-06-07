import type { FoodItemWithStock } from '../types'

const CACHE_KEY = 'food_items_cache'
const CACHE_TIMESTAMP_KEY = 'food_items_cache_timestamp'
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

export function getCachedItems(): FoodItemWithStock[] | null {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    const timestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY)

    if (!cached || !timestamp) return null

    const cacheAge = Date.now() - parseInt(timestamp, 10)
    if (cacheAge > CACHE_TTL_MS) {
      clearCache()
      return null
    }

    return JSON.parse(cached) as FoodItemWithStock[]
  } catch {
    return null
  }
}

export function setCacheItems(items: FoodItemWithStock[]): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(items))
    localStorage.setItem(CACHE_TIMESTAMP_KEY, String(Date.now()))
  } catch {
    // Ignore localStorage errors
  }
}

export function clearCache(): void {
  try {
    localStorage.removeItem(CACHE_KEY)
    localStorage.removeItem(CACHE_TIMESTAMP_KEY)
  } catch {
    // Ignore localStorage errors
  }
}

export function getCacheAge(): number | null {
  try {
    const timestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY)
    if (!timestamp) return null
    return Date.now() - parseInt(timestamp, 10)
  } catch {
    return null
  }
}
