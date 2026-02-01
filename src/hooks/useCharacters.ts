import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Character } from '@/lib/supabase/types'

export function useCharacters() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchCharacters() {
      setLoading(true)
      const { data, error } = await supabase
        .from('characters')
        .select('*')
        .order('order')

      if (error) {
        console.error('Failed to fetch characters:', error)
        setError(error.message)
      } else {
        setCharacters((data as Character[]) || [])
      }
      setLoading(false)
    }

    fetchCharacters()
  }, [])

  return { characters, loading, error }
}
