import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

// ログイン画面（メールアドレス＋パスワード）
// ホーム画面に追加したアプリ（PWA）でも完結するよう、メールのリンクは使わない
export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSending(true)
    setError('')
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setSending(false)
    if (signInError) {
      setError(
        signInError.message === 'Invalid login credentials'
          ? 'メールアドレスかパスワードが違います'
          : `ログインできませんでした（${signInError.message}）`,
      )
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 safe-bottom">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-sm space-y-4 rounded-xl border border-gray-200 bg-white p-5"
      >
        <h1 className="text-center text-lg font-semibold">食材管理</h1>
        <p className="text-center text-sm text-gray-500">
          ログインは端末ごとに最初の1回だけです
        </p>

        <label className="block space-y-1">
          <span className="text-sm text-gray-600">メールアドレス</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="block min-h-11 w-full rounded-lg border border-gray-300 px-3"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm text-gray-600">パスワード</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="block min-h-11 w-full rounded-lg border border-gray-300 px-3"
          />
        </label>

        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={sending}
          className="min-h-12 w-full rounded-lg bg-green-600 font-medium text-white disabled:opacity-50"
        >
          {sending ? 'ログイン中…' : 'ログイン'}
        </button>
      </form>
    </div>
  )
}
