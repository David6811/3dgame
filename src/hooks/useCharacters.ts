import { useState, useEffect } from 'react'
import { characterService } from '@/services'
import type { Character } from '@/lib/supabase/types'

export function useCharacters() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchCharacters() {
      setLoading(true)
      try {
        const data = await characterService.getAll()
        setCharacters(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchCharacters()
  }, [])

  return { characters, loading, error }
}
