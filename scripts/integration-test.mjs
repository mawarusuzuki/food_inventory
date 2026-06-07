import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'

const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:5176'
const artifactDir = new URL('../artifacts/integration-test/', import.meta.url)
const testName = `統合テスト食材-${Date.now()}`
const editedName = `${testName}-編集済`
const results = []

function record(name, details = '') {
  results.push({ name, status: 'passed', details })
  console.log(`PASS: ${name}${details ? ` (${details})` : ''}`)
}

async function screenshot(page, name) {
  await page.screenshot({
    path: new URL(name, artifactDir).pathname,
    fullPage: true,
  })
}

async function main() {
  await mkdir(artifactDir, { recursive: true })
  const browser = await chromium.launch()
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const page = await context.newPage()
  page.on('console', (message) => {
    if (message.type() === 'error') console.error(`BROWSER: ${message.text()}`)
  })

  try {
    await page.goto(baseUrl, { waitUntil: 'networkidle' })
    await page.getByText('読み込み中…').waitFor({ state: 'detached' })
    await page.getByRole('heading', { name: '食材管理' }).waitFor()
    const initialItemCount = await page.getByRole('button', { name: '編集' }).count()
    record('ホーム画面とSupabase一覧取得', `${initialItemCount}件`)
    await screenshot(page, '01-home.png')

    await page.getByRole('button', { name: '食材を追加' }).click()
    await page.getByRole('heading', { name: '食材を追加' }).waitFor()
    await page.getByRole('button', { name: '保存する' }).click()
    await page.getByText('食材名を入力してください').waitFor()
    record('新規登録の必須入力エラー')
    await screenshot(page, '02-validation.png')

    await page.getByPlaceholder('例: 卵').fill(testName)
    await page.locator('select').nth(0).selectOption({ label: '野菜' })
    await page.locator('select').nth(1).selectOption({ label: '個' })
    await page.getByPlaceholder('任意').fill('Phase 1 統合テスト')
    await page.locator('input[type="number"]').fill('7')
    await page.getByRole('button', { name: '保存する' }).click()
    await page.waitForURL(`${baseUrl}/`)
    await page.getByText(editedName).waitFor({ state: 'detached' }).catch(() => {})
    await page.getByText(testName, { exact: true }).waitFor()
    record('新規食材と初回在庫の登録')
    await screenshot(page, '03-registered.png')

    const search = page.getByPlaceholder('食材を検索')
    await search.fill(testName)
    await page.getByText(testName, { exact: true }).waitFor()
    const filteredCount = await page.getByRole('button', { name: '編集' }).count()
    if (filteredCount !== 1) throw new Error(`検索結果が1件ではありません: ${filteredCount}`)
    record('ホーム画面の検索')

    const itemCard = page.getByText(testName, { exact: true }).locator('xpath=ancestor::article')
    await itemCard.getByRole('button', { name: '編集' }).click()
    await page.getByRole('heading', { name: '食材を編集' }).waitFor()
    await page.getByPlaceholder('例: 卵').fill(editedName)
    await page.getByPlaceholder('任意').fill('編集フロー確認済み')
    await page.getByRole('button', { name: '保存する' }).click()
    await page.waitForURL(`${baseUrl}/`)
    await page.getByText(editedName, { exact: true }).waitFor()
    record('既存食材の編集とホームへの遷移')
    await screenshot(page, '04-edited.png')

    const editedCard = page.getByText(editedName, { exact: true }).locator('xpath=ancestor::article')
    await editedCard.getByRole('button', { name: '消費' }).click()
    await page.getByRole('dialog').waitFor()
    await page.locator('#consume-amount').fill('2')
    await page.getByRole('dialog').getByRole('button', { name: '消費する' }).click()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await editedCard.getByText('合計 5 個', { exact: true }).waitFor()
    record('消費処理による在庫数量の減算', '7個→5個')
    await screenshot(page, '05-consumed.png')

    await editedCard.getByRole('button', { name: '編集' }).click()
    await page.getByRole('heading', { name: '食材を編集' }).waitFor()
    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: '削除' }).click()
    await page.waitForURL(`${baseUrl}/`)
    await page.getByText(editedName, { exact: true }).waitFor({ state: 'detached' })
    record('テストデータの削除')

    await page.route('**/rest/v1/**', (route) => route.abort('internetdisconnected'))
    await page.reload({ waitUntil: 'networkidle' })
    await page.getByText(/データの取得に失敗しました/).waitFor()
    await page.getByRole('button', { name: '再読み込み' }).waitFor()
    record('ネットワークエラー表示と再試行導線')
    await screenshot(page, '06-network-error.png')

    await writeFile(
      new URL('results.json', artifactDir),
      `${JSON.stringify({ baseUrl, testName, results }, null, 2)}\n`,
    )
  } finally {
    await browser.close()
  }
}

main().catch(async (error) => {
  console.error(error)
  process.exitCode = 1
})
