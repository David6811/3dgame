import { useState, useEffect, useCallback } from 'react'
import { authService } from '@/services'
import type { User } from '@supabase/supabase-js'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 获取初始会话
    authService.getSession().then(session => {
      setUser(session?.user ?? null)
      setLoading(false)
    }).catch(() => {
      setLoading(false)
    })

    // 监听认证状态变化
    const { data: { subscription } } = authService.onAuthStateChange((_event, session) => {
      setUser((session as { user: User } | null)?.user ?? null)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const data = await authService.signIn(email, password)
      return { data, error: null }
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : '登录失败' }
    }
  }, [])

  const signUp = useCallback(async (email: string, password: string, nickname?: string) => {
    try {
      const data = await authService.signUp(email, password, nickname)
      return { data, error: null }
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : '注册失败' }
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await authService.signOut()
      return { error: null }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '退出失败' }
    }
  }, [])

  return {
    user,
    loading,
    isAuthenticated: !!user,
    signIn,
    signUp,
    signOut
  }
}
