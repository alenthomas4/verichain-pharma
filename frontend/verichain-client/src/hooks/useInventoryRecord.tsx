import { useState, useEffect } from 'react'
import type { InventoryRecord } from '../types/inventoryRecord'
import { authHeaders, getStoredAuth, handleUnauthorized } from '../lib/auth'

function normalizeRole(role: string): string {
  return role.replace(/^ROLE_/, '')
}

function isWarehouseUser(): boolean {
  const auth = getStoredAuth()
  if (!auth) return false

  const candidates = [auth.role, ...(auth.user?.roles ?? [])]
    .filter((role): role is string => Boolean(role))
    .map(normalizeRole)

  return candidates.some((role) => role === 'WAREHOUSE_MGR' || role === 'WAREHOUSE_MANAGER' || role === 'MANUFACTURER')
}

export function useInventoryRecord() {
  const [records, setRecords] = useState<InventoryRecord[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchRecords()
  }, [])

  const fetchRecords = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = isWarehouseUser()
        ? await fetchWarehouseInventory()
        : await fetchDefaultInventory()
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
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(record),
      })
      if (res.status === 401) {
        handleUnauthorized()
        throw new Error('Session expired. Please sign in again.')
      }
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
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(record),
      })
      if (res.status === 401) {
        handleUnauthorized()
        throw new Error('Session expired. Please sign in again.')
      }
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

  const deleteRecord = async (
    storageLocation: string,
    drugId: number,
    batchNo: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(
        `/api/inventory/${encodeURIComponent(storageLocation)}/drug/${drugId}/batch/${encodeURIComponent(batchNo)}`,
        {
          method: 'DELETE',
          headers: authHeaders(),
        },
      )

      if (res.status === 401) {
        handleUnauthorized()
        throw new Error('Session expired. Please sign in again.')
      }
      if (!res.ok) throw new Error(`Server error ${res.status}`)

      setRecords((prev) =>
        prev.filter(
          (r) =>
            !(r.storageLocation === storageLocation && r.drugId === drugId && r.batchNo === batchNo),
        ),
      )

      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete record' }
    }
  }

  return { records, loading, error, addRecord, updateRecord, deleteRecord, refetch: fetchRecords }
}

async function fetchDefaultInventory(): Promise<unknown> {
  const res = await fetch('/api/inventory', { headers: authHeaders() })
  if (res.status === 401) {
    handleUnauthorized()
    throw new Error('Session expired. Please sign in again.')
  }
  if (!res.ok) throw new Error(`Server error ${res.status}`)
  return res.json() as Promise<unknown>
}

async function fetchWarehouseInventory(): Promise<unknown> {
  const endpoints = [
    '/api/warehouse/me/inventory',
    '/api/inventory',
  ]

  for (const endpoint of endpoints) {
    const res = await fetch(endpoint, { headers: authHeaders() })
    if (res.ok) {
      return res.json() as Promise<unknown>
    }

    if (res.status === 401) {
      handleUnauthorized()
      throw new Error('Session expired. Please sign in again.')
    }

    if (res.status !== 404 || endpoint === endpoints[endpoints.length - 1]) {
      throw new Error(`Server error ${res.status}`)
    }
  }

  return []
}
