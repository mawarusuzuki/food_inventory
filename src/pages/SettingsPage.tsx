import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function SettingsPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle')
  const [warnDays, setWarnDays] = useState(() => {
    return parseInt(localStorage.getItem('warnDays') ?? '3', 10)
  })
  const [showZero, setShowZero] = useState(() => {
    return localStorage.getItem('showZero') !== 'false'
  })

  useEffect(() => {
    localStorage.setItem('warnDays', String(warnDays))
  }, [warnDays])

  useEffect(() => {
    localStorage.setItem('showZero', String(showZero))
  }, [showZero])

  const checkConnection = async () => {
    setStatus('checking')
    try {
      const { error } = await supabase.from('food_items').select('id').limit(1)
      setStatus(error ? 'error' : 'ok')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <button onClick={() => navigate('/')} className="text-green-600 font-medium">← 戻る</button>
        <h1 className="text-base font-semibold">設定</h1>
      </header>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Connection */}
        <section className="bg-white rounded-xl border p-4 space-y-3">
          <h2 className="text-sm font-semibold text-gray-500">Supabase 接続</h2>
          <button
            className="border rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50"
            onClick={checkConnection}
            disabled={status === 'checking'}
          >
            {status === 'checking' ? '確認中…' : '接続テスト'}
          </button>
          {status === 'ok' && <p className="text-green-600 text-sm">✓ 接続OK</p>}
          {status === 'error' && (
            <p className="text-red-500 text-sm">接続失敗。環境変数を確認してください。</p>
          )}
        </section>

        {/* Display settings */}
        <section className="bg-white rounded-xl border p-4 space-y-4">
          <h2 className="text-sm font-semibold text-gray-500">表示設定</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">期限警告の日数</p>
              <p className="text-xs text-gray-400">この日数以内の食材をハイライト</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="w-8 h-8 border rounded-lg text-lg"
                onClick={() => setWarnDays((d) => Math.max(1, d - 1))}
              >-</button>
              <span className="w-6 text-center">{warnDays}</span>
              <button
                className="w-8 h-8 border rounded-lg text-lg"
                onClick={() => setWarnDays((d) => d + 1)}
              >+</button>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">在庫ゼロを表示する</p>
              <p className="text-xs text-gray-400">オフにすると空の食材を隠す</p>
            </div>
            <button
              className={`w-12 h-6 rounded-full transition-colors ${showZero ? 'bg-green-500' : 'bg-gray-300'}`}
              onClick={() => setShowZero((v) => !v)}
            >
              <span
                className={`block w-5 h-5 bg-white rounded-full shadow transition-transform mx-0.5 ${showZero ? 'translate-x-6' : ''}`}
              />
            </button>
          </div>
        </section>

        {/* PWA install guide */}
        <section className="bg-white rounded-xl border p-4 space-y-2">
          <h2 className="text-sm font-semibold text-gray-500">ホーム画面に追加</h2>
          <p className="text-sm text-gray-600">
            <strong>iPhone (Safari)</strong>: 下部の共有ボタン →「ホーム画面に追加」
          </p>
          <p className="text-sm text-gray-600">
            <strong>Android (Chrome)</strong>: 右上メニュー →「ホーム画面に追加」
          </p>
        </section>

        <p className="text-center text-xs text-gray-300">食材管理アプリ v1.0</p>
      </div>
    </div>
  )
}
