import { readFile } from 'node:fs/promises'

const envText = await readFile(new URL('../.env.local', import.meta.url), 'utf8')
const env = Object.fromEntries(
  envText
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const separator = line.indexOf('=')
      return [line.slice(0, separator), line.slice(separator + 1)]
    }),
)

const restUrl = `${env.VITE_SUPABASE_URL}/rest/v1`
const headers = {
  apikey: env.VITE_SUPABASE_ANON_KEY,
  Authorization: `Bearer ${env.VITE_SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
}
const name = `DB統合テスト-${Date.now()}`
let itemId

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

async function request(path, options = {}) {
  const response = await fetch(`${restUrl}/${path}`, {
    ...options,
    headers: { ...headers, ...options.headers },
  })
  if (!response.ok) {
    throw new Error(`${options.method ?? 'GET'} ${path}: ${response.status} ${await response.text()}`)
  }
  if (response.status === 204) return null
  return response.json()
}

try {
  const existing = await request('food_items?select=id')
  console.log(`PASS: food_items一覧取得 (${existing.length}件)`)

  const [item] = await request('food_items', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      name,
      category: '野菜',
      unit: '個',
      memo: 'Phase 1 DB統合テスト',
    }),
  })
  itemId = item.id
  console.log('PASS: food_items新規登録')

  const [batch] = await request('stock_batches', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      food_item_id: itemId,
      quantity: 7,
      expiry_date: null,
      purchased_at: new Date().toISOString().slice(0, 10),
    }),
  })
  console.log('PASS: stock_batches新規登録')

  const [updated] = await request(`food_items?id=eq.${itemId}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ name: `${name}-編集済` }),
  })
  assert(updated.name.endsWith('-編集済'), '食材名が更新されていません')
  console.log('PASS: food_items編集')

  const [consumed] = await request(`stock_batches?id=eq.${batch.id}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ quantity: 5 }),
  })
  assert(consumed.quantity === 5, '在庫数量が5に更新されていません')
  console.log('PASS: 在庫数量減算 (7個→5個)')
} finally {
  if (itemId) {
    await request(`food_items?id=eq.${itemId}`, { method: 'DELETE' })
    const remaining = await request(`stock_batches?select=id&food_item_id=eq.${itemId}`)
    assert(remaining.length === 0, '関連在庫バッチがcascade削除されていません')
    console.log('PASS: テストデータ削除とcascade確認')
  }
}
