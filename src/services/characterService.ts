import { supabase } from '@/lib/supabase'
import type { Character } from '@/lib/supabase/types'

export const characterService = {
  async getAll(): Promise<Character[]> {
    const { data, error } = await supabase
      .from('characters')
      .select('*')
      .order('order')

    if (error) {
      console.error('Failed to fetch characters:', error)
      throw error
    }

    return (data as Character[]) || []
  },

  async getById(id: string): Promise<Character | null> {
    const { data, error } = await supabase
      .from('characters')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      console.error('Failed to fetch character:', error)
      throw error
    }

    return data as Character
  },

  async getByHanzi(hanzi: string): Promise<Character | null> {
    const { data, error } = await supabase
      .from('characters')
      .select('*')
      .eq('hanzi', hanzi)
      .single()

    if (error) {
      console.error('Failed to fetch character by hanzi:', error)
      throw error
    }

    return data as Character
  },
}
