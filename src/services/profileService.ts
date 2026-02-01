import { supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/supabase/types'

export const profileService = {
  async getById(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      console.error('Failed to fetch profile:', error)
      throw error
    }

    return data as Profile
  },

  async update(userId: string, updates: Partial<Profile>): Promise<void> {
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)

    if (error) {
      console.error('Failed to update profile:', error)
      throw error
    }
  },

  async addCoins(userId: string, amount: number): Promise<void> {
    const profile = await this.getById(userId)
    if (!profile) throw new Error('Profile not found')

    await this.update(userId, { coins: profile.coins + amount })
  },

  async addArrows(userId: string, amount: number): Promise<void> {
    const profile = await this.getById(userId)
    if (!profile) throw new Error('Profile not found')

    await this.update(userId, { arrows: profile.arrows + amount })
  },

  async useArrows(userId: string, amount: number): Promise<boolean> {
    const profile = await this.getById(userId)
    if (!profile) throw new Error('Profile not found')

    if (profile.arrows < amount) return false

    await this.update(userId, { arrows: profile.arrows - amount })
    return true
  },
}
