import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNetworkStatus } from '../hooks/useNetworkStatus'
import { supabase } from '../lib/supabase'
import { clearCache } from '../lib/cache'

type ConnectionStatus = 'checking' | 'ok' | 'error'

export default function Settings() {
  const navigate = useNavigate()
  const networkStatus = useNetworkStatus()
  const [status, setStatus] = useState<ConnectionStatus>('checking')
  const [warnDays, setWarnDays] = useState(() => {
    return parseInt(localStorage.getItem('warnDays') ?? '3', 10)
  })
  const [showZero, setShowZero] = useState(() => {
    return localStorage.getItem('showZero') !== 'false'
  })

  const handleWarnDaysChange = (value: number) => {
    const newValue = Math.max(1, value)
    setWarnDays(newValue)
    localStorage.setItem('warnDays', String(newValue))
  }

  const handleShowZeroChange = () => {
    const newValue = !showZero
    setShowZero(newValue)
    localStorage.setItem('showZero', String(newValue))
  }

  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setEmail(data.session?.user.email ?? null)
    })
  }, [])

  const handleLogout = async () => {
    if (!window.confirm('ログアウトしますか？')) return
    clearCache()
    await supabase.auth.signOut()
    navigate('/')
  }

  const checkConnection = async () => {
    setStatus('checking')

    try {
      const { error } = await supabase.from('food_items').select('id').limit(1)
      setStatus(error ? 'error' : 'ok')
    } catch {
      setStatus('error')
    }
  }

  useEffect(() => {
    let active = true

    const loadConnectionStatus = async () => {
      try {
        const { error } = await supabase.from('food_items').select('id').limit(1)
        if (active) setStatus(error ? 'error' : 'ok')
      } catch {
        if (active) setStatus('error')
      }
    }

    void loadConnectionStatus()

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 flex items-center gap-1 border-b bg-white px-1 py-1">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-11 px-3 font-medium text-green-600"
        >
          ← 戻る
        </button>
        <h1 className="text-base font-semibold">設定</h1>
      </header>

      <main className="mx-auto max-w-lg space-y-4 px-4 pt-4 safe-bottom">
        <section className="space-y-3 rounded-xl border bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-500">Supabase 接続</h2>
            <span
              className={`inline-block w-3 h-3 rounded-full ${
                networkStatus === 'online' ? 'bg-green-500' : 'bg-red-500'
              }`}
              aria-label={`ネットワーク: ${networkStatus}`}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <p
              className={`text-sm ${
                status === 'ok'
                  ? 'text-green-600'
                  : status === 'error'
                    ? 'text-red-600'
                    : 'text-gray-500'
              }`}
              role="status"
            >
              {status === 'checking' && '接続を確認しています…'}
              {status === 'ok' && '✓ Supabase接続済み'}
              {status === 'error' && '接続できません。環境変数を確認してください。'}
            </p>
            <button
              type="button"
              className="shrink-0 rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50"
              onClick={() => void checkConnection()}
              disabled={status === 'checking'}
            >
              再確認
            </button>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border bg-white p-4">
          <h2 className="text-sm font-semibold text-gray-500">表示設定</h2>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm">期限警告の日数</p>
              <p className="text-xs text-gray-400">この日数以内の食材をハイライト</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="w-11 h-11 border rounded-lg text-lg disabled:opacity-50"
                onClick={() => handleWarnDaysChange(warnDays - 1)}
              >
                −
              </button>
              <span className="w-6 text-center font-medium">{warnDays}</span>
              <button
                type="button"
                className="w-11 h-11 border rounded-lg text-lg"
                onClick={() => handleWarnDaysChange(warnDays + 1)}
              >
                +
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm">在庫ゼロを表示する</p>
              <p className="text-xs text-gray-400">オフにすると空の食材を隠す</p>
            </div>
            <button
              type="button"
              className={`w-12 h-6 rounded-full transition-colors ${
                showZero ? 'bg-green-500' : 'bg-gray-300'
              }`}
              onClick={handleShowZeroChange}
              role="switch"
              aria-checked={showZero}
            >
              <span
                className={`block w-5 h-5 bg-white rounded-full shadow transition-transform mx-0.5 ${
                  showZero ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>
        </section>

        <section className="space-y-2 rounded-xl border bg-white p-4">
          <h2 className="text-sm font-semibold text-gray-500">ホーム画面に追加</h2>
          <p className="text-sm text-gray-600">
            このアプリはホーム画面に追加すると、通常のアプリのようにすぐ起動できます。
          </p>
          <p className="text-sm text-gray-600">
            <strong>iPhone (Safari)</strong>: 共有ボタンから「ホーム画面に追加」を選択
          </p>
          <p className="text-sm text-gray-600">
            <strong>Android (Chrome)</strong>: メニューから「アプリをインストール」を選択
          </p>
        </section>

        <section className="space-y-3 rounded-xl border bg-white p-4">
          <h2 className="text-sm font-semibold text-gray-500">アカウント</h2>
          <p className="break-all text-sm text-gray-600">{email ?? '—'} でログイン中</p>
          <button
            type="button"
            className="min-h-11 w-full rounded-lg border border-red-300 font-medium text-red-600"
            onClick={() => void handleLogout()}
          >
            ログアウト
          </button>
        </section>

        <p className="text-center text-xs text-gray-300">食材管理アプリ v1.1</p>
      </main>
    </div>
  )
}
