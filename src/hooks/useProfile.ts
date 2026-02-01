import { useState, useEffect, useCallback } from 'react'
import { profileService } from '@/services'
import type { Profile } from '@/lib/supabase/types'

export function useProfile(userId: string | null) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return
    }

    async function fetchProfile() {
      if (!userId) return
      setLoading(true)
      try {
        const data = await profileService.getById(userId)
        setProfile(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [userId])

  const updateProfile = useCallback(async (updates: Partial<Profile>) => {
    if (!userId) return { error: 'No user ID' }

    try {
      await profileService.update(userId, updates)
      setProfile(prev => prev ? { ...prev, ...updates } : null)
      return { error: null }
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unknown error' }
    }
  }, [userId])

  return { profile, loading, error, updateProfile }
}
