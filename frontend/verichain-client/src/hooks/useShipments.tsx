import { useState, useEffect } from 'react'
import type { Shipment } from '../types/shipment'
import { authHeaders, getStoredAuth, handleUnauthorized } from '../lib/auth'
import { acceptShipment as acceptShipmentRequest } from '../lib/shipmentAcceptance'

type ShipmentItemInput = {
  drugId: number
  batchNo: string
  qtyShipped: number
}

type ShipmentItemPayload = ShipmentItemInput & {
  shipmentId: number
  lineNo: number
}

function normalizeRole(role: string): string {
  return role.replace(/^ROLE_/, '').toUpperCase()
}

function hasAnyRole(targetRoles: string[]): boolean {
  const auth = getStoredAuth()
  if (!auth) return false

  const candidates = [auth.role, ...(auth.user?.roles ?? [])]
    .filter((role): role is string => Boolean(role))
    .map(normalizeRole)

  return candidates.some((role) => targetRoles.includes(role))
}

function isPharmacistUser(): boolean {
  return hasAnyRole(['PHARMACIST'])
}

function isWarehouseUser(): boolean {
  return hasAnyRole(['WAREHOUSE_MGR', 'WAREHOUSE_MANAGER', 'MANUFACTURER'])
}

function shipmentsEndpoint(): string {
  return '/api/shipments'
}

export function useShipments() {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchShipments()
  }, [])

  const fetchShipments = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = isWarehouseUser()
        ? await fetchWarehouseShipments()
        : await fetchDefaultShipments()
      setShipments(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shipments')
    } finally {
      setLoading(false)
    }
  }

  const addShipment = async (shipment: Omit<Shipment, 'shipmentId' | 'receiveTimestamp' | 'senderName' | 'receiverName'>): Promise<{ ok: boolean; error?: string }> => {
    try {
      // datetime-local gives "YYYY-MM-DDTHH:mm" — Java LocalDateTime needs seconds
      const normalizeTs = (ts: string | null) => {
        if (!ts) return null
        return ts.length === 16 ? `${ts}:00` : ts
      }

      const body = {
        ...shipment,
        shipTimestamp: normalizeTs(shipment.shipTimestamp),
      }

      const res = await fetch('/api/shipments', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const created: Shipment = await res.json()
      setShipments(prev => [...prev, created])
      return { ok: true }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add shipment'
      return { ok: false, error: msg }
    }
  }

  const createShipmentWithItems = async (input: {
    senderFacilityId: number
    receiverFacilityId: number
    shipmentStatus: Shipment['shipmentStatus']
    items: ShipmentItemInput[]
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const mergedItems = mergeDuplicateItems(input.items)
      if (mergedItems.length === 0) {
        return { ok: false, error: 'At least one shipment item is required.' }
      }

      const headerRes = await fetch('/api/shipments', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          senderFacilityId: input.senderFacilityId,
          receiverFacilityId: input.receiverFacilityId,
          shipmentStatus: input.shipmentStatus,
        }),
      })

      if (!headerRes.ok) {
        return { ok: false, error: await extractServerError(headerRes, `Failed to create shipment (${headerRes.status})`) }
      }

      const raw = await headerRes.json() as Record<string, unknown>
      // Backend may return `id` or `shipmentId`
      const shipmentId = Number(raw.shipmentId ?? raw.id ?? 0)
      if (!shipmentId) {
        return { ok: false, error: 'Shipment was created but no shipmentId was returned by the server.' }
      }
      const created: Shipment = { ...raw, shipmentId } as unknown as Shipment

      const lineItems: ShipmentItemPayload[] = mergedItems.map((item, index) => ({
        shipmentId: created.shipmentId,
        lineNo: index + 1,
        drugId: item.drugId,
        batchNo: item.batchNo,
        qtyShipped: item.qtyShipped,
      }))

      const itemResult = await createShipmentItems(lineItems)
      if (!itemResult.ok) {
        return { ok: false, error: itemResult.error }
      }

      setShipments(prev => [...prev, created])
      return { ok: true }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create shipment with items'
      return { ok: false, error: msg }
    }
  }

  const acceptShipment = async (
    shipmentId: number,
    actualByLine?: Record<number, number>,
  ): Promise<{ ok: boolean; error?: string }> => {
    const result = await acceptShipmentRequest({ shipmentId, actualByLine })
    if (!result.ok) {
      return { ok: false, error: result.error }
    }

    setShipments((prev) =>
      prev.map((shipment) =>
        shipment.shipmentId === shipmentId
          ? {
              ...shipment,
              shipmentStatus: 'DELIVERED',
              receiveTimestamp: result.receiveTimestamp ?? shipment.receiveTimestamp,
            }
          : shipment,
      ),
    )

    return { ok: true }
  }

  return {
    shipments,
    loading,
    error,
    addShipment,
    createShipmentWithItems,
    acceptShipment,
    refetch: fetchShipments,
  }
}

async function fetchDefaultShipments(): Promise<unknown> {
  const auth = getStoredAuth()
  const facilityId = auth?.user?.facilityId ?? null

  const res = await fetch(shipmentsEndpoint(), { headers: authHeaders() })
  if (res.status === 401) {
    handleUnauthorized()
    throw new Error('Session expired. Please sign in again.')
  }
  if (!res.ok) throw new Error(`Server error ${res.status}`)

  const data = await res.json() as unknown
  if (!facilityId || !Array.isArray(data)) return data

  return (data as Array<Record<string, unknown>>).filter(
    (s) => s.senderFacilityId === facilityId || s.receiverFacilityId === facilityId,
  )
}

async function fetchWarehouseShipments(): Promise<unknown> {
  const endpoints = [
    '/api/warehouse/me/shipments/with-facilities',
    '/api/warehouse/me/shipments',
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
    // Any other failure (403, 404, 500) — try next, then fall back
  }

  // Warehouse-specific endpoints unavailable for this role — fall back to the
  // general shipments list filtered by the user's own facility.
  const facilityId = getStoredAuth()?.user?.facilityId ?? null
  const res = await fetch('/api/shipments', { headers: authHeaders() })
  if (res.status === 401) {
    handleUnauthorized()
    throw new Error('Session expired. Please sign in again.')
  }
  if (!res.ok) throw new Error(`Server error ${res.status}`)

  const data = await res.json() as unknown
  if (!facilityId || !Array.isArray(data)) return data
  return (data as Array<Record<string, unknown>>).filter(
    (s) => s.senderFacilityId === facilityId || s.receiverFacilityId === facilityId,
  )
}

function mergeDuplicateItems(items: ShipmentItemInput[]): ShipmentItemInput[] {
  const merged = new Map<string, ShipmentItemInput>()

  for (const item of items) {
    const key = `${item.drugId}::${item.batchNo}`
    const existing = merged.get(key)
    if (existing) {
      existing.qtyShipped += item.qtyShipped
    } else {
      merged.set(key, { ...item })
    }
  }

  return Array.from(merged.values())
}

async function createShipmentItems(items: ShipmentItemPayload[]): Promise<{ ok: boolean; error?: string }> {
  const headers = authHeaders({ 'Content-Type': 'application/json' })
  const bulkErrors: string[] = []

  const bulkEndpoints = ['/api/shipment-items/bulk', '/api/shipmentitems/bulk']
  for (const endpoint of bulkEndpoints) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(items),
    })

    if (res.ok) return { ok: true }

    const bulkError = await extractServerError(
      res,
      `Bulk endpoint ${endpoint} failed (${res.status})`,
    )
    bulkErrors.push(bulkError)
  }

  const singleEndpoints = ['/api/shipment-items', '/api/shipmentitems']
  for (const item of items) {
    let posted = false

    for (const endpoint of singleEndpoints) {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(item),
      })

      if (res.ok) {
        posted = true
        break
      }
      // Try next endpoint regardless of error status
    }

    if (!posted) {
      return {
        ok: false,
        error: bulkErrors.length > 0
          ? `Shipment header created, but items could not be saved. Bulk errors: ${bulkErrors.join(' | ')}`
          : 'Shipment header created, but item endpoint was not found. Expected /api/shipment-items (or /bulk variant).',
      }
    }
  }

  return { ok: true }
}

async function extractServerError(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json() as { message?: string; error?: string }
    return body.message || body.error || fallback
  } catch {
    return fallback
  }
}