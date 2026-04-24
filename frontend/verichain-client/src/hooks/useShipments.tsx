import { useState, useEffect } from 'react'
import type { Shipment } from '../types/shipment'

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
      const res = await fetch('/api/shipments')
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const data: unknown = await res.json()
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
        headers: { 'Content-Type': 'application/json' },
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

  return { shipments, loading, error, addShipment }
}