import { supabase } from '@/lib/supabase'
import type { UserProgress } from '@/lib/supabase/types'

export const progressService = {
  async getByUserId(userId: string): Promise<UserProgress[]> {
    const { data, error } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)

    if (error) {
      console.error('Failed to fetch user progress:', error)
      throw error
    }

    return (data as UserProgress[]) || []
  },

  async getByUserAndCharacter(userId: string, characterId: string): Promise<UserProgress | null> {
    const { data, error } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('character_id', characterId)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Failed to fetch progress:', error)
      throw error
    }

    return data as UserProgress | null
  },

  async upsert(userId: string, characterId: string, updates: Partial<UserProgress>): Promise<void> {
    const existing = await this.getByUserAndCharacter(userId, characterId)

    if (existing) {
      const { error } = await supabase
        .from('user_progress')
        .update(updates)
        .eq('id', existing.id)

      if (error) {
        console.error('Failed to update progress:', error)
        throw error
      }
    } else {
      const { error } = await supabase
        .from('user_progress')
        .insert({
          user_id: userId,
          character_id: characterId,
          ...updates,
        })

      if (error) {
        console.error('Failed to insert progress:', error)
        throw error
      }
    }
  },

  async markCompleted(userId: string, characterId: string, stars: number): Promise<void> {
    await this.upsert(userId, characterId, {
      completed: true,
      stars,
      completed_at: new Date().toISOString(),
    })
  },
}
