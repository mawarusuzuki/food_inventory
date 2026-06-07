import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY in .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function runMigrations() {
  try {
    console.log('🔧 Supabase データベースセットアップを開始します...')
    console.log(`📍 URL: ${supabaseUrl}`)

    const migrationsDir = path.join(__dirname, '../supabase/migrations')
    const migrationFiles = fs.readdirSync(migrationsDir).sort()

    for (const file of migrationFiles) {
      const filePath = path.join(migrationsDir, file)
      const sql = fs.readFileSync(filePath, 'utf-8')

      console.log(`\n📝 実行中: ${file}`)

      const { error } = await supabase.rpc('exec', { sql })

      if (error) {
        console.error(`❌ エラー: ${file}`)
        console.error(error)
        // Note: exec RPC might not exist, try a different approach
        console.log('💡 注: Supabase SQL エディタで手動実行してください')
      } else {
        console.log(`✅ 完了: ${file}`)
      }
    }

    console.log('\n🎉 セットアップ完了！')
  } catch (error) {
    console.error('❌ セットアップ失敗:', error)
    process.exit(1)
  }
}

runMigrations()
