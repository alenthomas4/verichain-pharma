import { useState, useEffect } from 'react'
import type { Facility } from '../types/facility'
import { authHeaders } from '../lib/auth'

export function useFacilities() {
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchFacilities()
  }, [])

  const fetchFacilities = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/facilities', { headers: authHeaders() })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const data: unknown = await res.json()
      setFacilities(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load facilities')
    } finally {
      setLoading(false)
    }
  }

  const addFacility = async (facility: Omit<Facility, 'facilityId'>): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/facilities', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(facility),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const created: Facility = await res.json()
      setFacilities(prev => [...prev, created])
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to add facility' }
    }
  }

  const updateFacility = async (facilityId: number, facility: Omit<Facility, 'facilityId'>): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/facilities/${facilityId}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ ...facility, facilityId }),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const updated: Facility = await res.json()
      setFacilities(prev => prev.map(f => f.facilityId === facilityId ? updated : f))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to update facility' }
    }
  }

  const deleteFacility = async (facilityId: number): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/facilities/${facilityId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setFacilities(prev => prev.filter(f => f.facilityId !== facilityId))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete facility' }
    }
  }

  return { facilities, loading, error, addFacility, updateFacility, deleteFacility, refetch: fetchFacilities }
}
