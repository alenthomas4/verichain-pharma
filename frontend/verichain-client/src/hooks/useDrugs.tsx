import { useState, useEffect } from 'react'
import type { Drug } from '../types/drug'
import { authHeaders } from '../lib/auth'

export function useDrugs() {
  const [drugs, setDrugs] = useState<Drug[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchDrugs()
  }, [])

  const fetchDrugs = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/drugs', { headers: authHeaders() })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const data: unknown = await res.json()
      setDrugs(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load drugs')
    } finally {
      setLoading(false)
    }
  }

  const addDrug = async (drug: Omit<Drug, 'drugId'>): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/drugs', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(drug),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const created: Drug = await res.json()
      setDrugs(prev => [...prev, created])
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to add drug' }
    }
  }

  const updateDrug = async (drugId: number, drug: Omit<Drug, 'drugId'>): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/drugs/${drugId}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ ...drug, drugId }),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const updated: Drug = await res.json()
      setDrugs(prev => prev.map(d => d.drugId === drugId ? updated : d))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to update drug' }
    }
  }

  const deleteDrug = async (drugId: number): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/drugs/${drugId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setDrugs(prev => prev.filter(d => d.drugId !== drugId))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete drug' }
    }
  }

  return { drugs, loading, error, addDrug, updateDrug, deleteDrug, refetch: fetchDrugs }
}
