import { useState, useEffect } from 'react'
import type { DrugBatch } from '../types/drugBatch'
import { authHeaders } from '../lib/auth'

export function useDrugBatches() {
  const [batches, setBatches] = useState<DrugBatch[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchBatches()
  }, [])

  const fetchBatches = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/drug-batches', { headers: authHeaders() })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const data: unknown = await res.json()
      setBatches(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load drug batches')
    } finally {
      setLoading(false)
    }
  }

  const addBatch = async (batch: DrugBatch): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/drug-batches', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(batch),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const created: DrugBatch = await res.json()
      setBatches(prev => [...prev, created])
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to add batch' }
    }
  }

  const updateBatch = async (batchNo: string, batch: DrugBatch): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/drug-batches/${encodeURIComponent(batchNo)}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(batch),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const updated: DrugBatch = await res.json()
      setBatches(prev => prev.map(b => b.batchNo === batchNo ? updated : b))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to update batch' }
    }
  }

  const deleteBatch = async (batchNo: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/drug-batches/${encodeURIComponent(batchNo)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setBatches(prev => prev.filter(b => b.batchNo !== batchNo))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete batch' }
    }
  }

  return { batches, loading, error, addBatch, updateBatch, deleteBatch, refetch: fetchBatches }
}
