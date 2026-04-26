import { useState, useEffect } from 'react'
import type { InventoryRecord } from '../types/inventoryRecord'

export function useInventoryRecord() {
  const [records, setRecords] = useState<InventoryRecord[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const getAuthHeaders = () => {
    const token = localStorage.getItem('vc_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  useEffect(() => {
    fetchRecords()
  }, [])

const fetchRecords = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/inventory', {
        headers: getAuthHeaders()
      })
      
      if (res.status === 401) throw new Error("Session expired. Please log in again.");
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      
      const data: unknown = await res.json()
      setRecords(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory records')
    } finally {
      setLoading(false)
    }
  }

  const addRecord = async (record: InventoryRecord): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const created: InventoryRecord = await res.json()
      setRecords(prev => [...prev, created])
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to add record' }
    }
  }

  const updateRecord = async (record: InventoryRecord): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/inventory', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const updated: InventoryRecord = await res.json()
      setRecords(prev =>
        prev.map(r =>
          r.storageLocation === updated.storageLocation &&
          r.drugId === updated.drugId &&
          r.batchNo === updated.batchNo
            ? updated
            : r
        )
      )
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to update record' }
    }
  }

  return { records, loading, error, addRecord, updateRecord, refetch: fetchRecords }
}
