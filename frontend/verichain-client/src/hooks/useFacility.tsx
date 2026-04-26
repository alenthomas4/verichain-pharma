import { useCallback, useEffect, useState } from 'react'
import type { Facility } from '../types/facility'
import { authHeaders } from '../lib/auth'

export function useFacility(facilityId: number | null | undefined) {
  const [facility, setFacility] = useState<Facility | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchFacility = useCallback(async () => {
    if (facilityId == null) {
      setFacility(null)
      setError(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/facilities/${facilityId}`, { headers: authHeaders() })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const data: unknown = await res.json()
      setFacility((data ?? null) as Facility | null)
    } catch (err) {
      setFacility(null)
      setError(err instanceof Error ? err.message : 'Failed to load facility')
    } finally {
      setLoading(false)
    }
  }, [facilityId])

  useEffect(() => {
    fetchFacility()
  }, [fetchFacility])

  return { facility, loading, error, refetch: fetchFacility }
}
