import { supabase } from '@/lib/supabase'

export const authService = {
  async signUp(email: string, password: string, nickname?: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nickname: nickname || '小学者' }
      }
    })

    if (error) {
      console.error('Sign up failed:', error)
      throw error
    }

    return data
  },

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) {
      console.error('Sign in failed:', error)
      throw error
    }

    return data
  },

  async signOut() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error('Sign out failed:', error)
      throw error
    }
  },

  async getSession() {
    const { data, error } = await supabase.auth.getSession()

    if (error) {
      console.error('Get session failed:', error)
      throw error
    }

    return data.session
  },

  async getUser() {
    const { data, error } = await supabase.auth.getUser()

    if (error) {
      console.error('Get user failed:', error)
      throw error
    }

    return data.user
  },

  onAuthStateChange(callback: (event: string, session: unknown) => void) {
    return supabase.auth.onAuthStateChange(callback)
  }
}
