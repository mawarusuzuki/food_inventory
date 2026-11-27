import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

// ログイン状態を返す。undefined は「確認中」、null は「未ログイン」
// セッションは端末の localStorage に保存され、自動で更新されるため、毎回のログインは不要
export function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  return session
}
