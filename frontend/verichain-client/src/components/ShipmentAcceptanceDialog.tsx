import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { authHeaders, handleUnauthorized } from '@/lib/auth'
import type { Shipment } from '../types/shipment'

type ShipmentLineItem = {
  shipmentId: number
  lineNo: number
  drugId: number
  batchNo: string
  qtyShipped: number
}

interface Props {
  open: boolean
  onOpenChange: (_open: boolean) => void
  shipment: Shipment | null
  onAccept: (result: {
    shipmentId: number
    hasDiscrepancy: boolean
    actualByLine: Record<number, number>
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string }
}

export default function ShipmentAcceptanceDialog({ open, onOpenChange, shipment, onAccept }: Props) {
  const [items, setItems] = useState<ShipmentLineItem[]>([])
  const [actualByLine, setActualByLine] = useState<Record<number, number>>({})
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !shipment) return

    let cancelled = false
    async function loadItems() {
      setLoading(true)
      setError(null)
      try {
        const data = await fetchShipmentItems(shipment.shipmentId)
        if (cancelled) return

        setItems(data)
        const next: Record<number, number> = {}
        data.forEach((item) => {
          next[item.lineNo] = item.qtyShipped
        })
        setActualByLine(next)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load shipment items')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadItems()
    return () => {
      cancelled = true
    }
  }, [open, shipment])

  const mismatchCount = useMemo(() => {
    return items.filter((item) => (actualByLine[item.lineNo] ?? 0) !== item.qtyShipped).length
  }, [actualByLine, items])

  const canAccept = shipment != null && !loading && !submitting && !error && items.length > 0

  async function handleAccept() {
    if (!shipment) return

    setSubmitting(true)
    const result = await onAccept({
      shipmentId: shipment.shipmentId,
      hasDiscrepancy: mismatchCount > 0,
      actualByLine,
    })
    setSubmitting(false)

    if (!result.ok) {
      setError(result.error ?? 'Failed to accept shipment')
      return
    }

    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col w-[min(95vw,760px)] max-w-[760px] max-h-[85vh] p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 shrink-0">
          <DialogTitle>
            Accept Shipment {shipment ? `#SH-${String(shipment.shipmentId).padStart(5, '0')}` : ''}
          </DialogTitle>
          <DialogDescription>
            Verify actual received quantities against expected shipment quantities.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-2">
          {loading && (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          )}

          {!loading && error && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
          )}

          {!loading && !error && items.length === 0 && (
            <p className="text-sm text-slate-500">No shipment items found for this shipment.</p>
          )}

          {!loading && !error && items.length > 0 && (
            <div className="rounded-lg border border-slate-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="py-2 px-3 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-400 w-12">Line</th>
                    <th className="py-2 px-3 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-400">Drug ID</th>
                    <th className="py-2 px-3 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-400">Batch</th>
                    <th className="py-2 px-3 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-400">Expected</th>
                    <th className="py-2 px-3 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-400">Actual</th>
                    <th className="py-2 px-3 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-400">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const actual = actualByLine[item.lineNo] ?? 0
                    const isMatch = actual === item.qtyShipped
                    return (
                      <tr
                        key={`${item.shipmentId}-${item.lineNo}`}
                        className="border-b border-slate-100 last:border-0 text-slate-700"
                      >
                        <td className="py-2.5 px-3 font-medium text-slate-600">{item.lineNo}</td>
                        <td className="py-2.5 px-3">{item.drugId}</td>
                        <td className="py-2.5 px-3 font-mono text-blue-600">{item.batchNo}</td>
                        <td className="py-2.5 px-3">{item.qtyShipped}</td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min={0}
                            value={actual}
                            onChange={(e) => {
                              const raw = Number(e.target.value)
                              setActualByLine((prev) => ({
                                ...prev,
                                [item.lineNo]: Number.isNaN(raw) ? 0 : raw,
                              }))
                            }}
                            className="h-8 w-20 rounded-md border border-slate-200 px-2 text-sm"
                          />
                        </td>
                        <td className={`py-2.5 px-3 font-medium ${isMatch ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {isMatch ? 'Match' : 'Mismatch'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!loading && !error && items.length > 0 && (
          <div className="shrink-0 flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3 text-sm">
            {mismatchCount === 0 ? (
              <span className="inline-flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                All item counts match expected quantities.
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-amber-700">
                <AlertTriangle className="h-4 w-4" />
                {mismatchCount} line item(s) differ from expected quantity.
              </span>
            )}

            <Button onClick={() => void handleAccept()} disabled={!canAccept}>
              {submitting ? 'Accepting...' : 'Accept Shipment'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

async function fetchShipmentItems(shipmentId: number): Promise<ShipmentLineItem[]> {
  const endpoints = [
    `/api/shipment-items/shipment/${shipmentId}`,
    `/api/shipment-items?shipmentId=${shipmentId}`,
    '/api/shipment-items',
  ]

  for (const endpoint of endpoints) {
    const res = await fetch(endpoint, { headers: authHeaders() })

    if (res.status === 401) {
      handleUnauthorized()
      throw new Error('Session expired. Please sign in again.')
    }

    if (!res.ok) continue

    const data = await res.json() as unknown
    // Pass shipmentId as fallback — some endpoints omit it from each item object
    const items = normalizeShipmentItems(data, shipmentId)
    const filtered = items.filter((item) => item.shipmentId === shipmentId)
    if (filtered.length > 0) return filtered
  }

  return []
}

function normalizeShipmentItems(data: unknown, fallbackShipmentId?: number): ShipmentLineItem[] {
  if (!Array.isArray(data)) return []

  return data
    .map((raw) => {
      if (!raw || typeof raw !== 'object') return null
      const item = raw as Record<string, unknown>

      const parsed: ShipmentLineItem = {
        shipmentId: Number(item.shipmentId ?? fallbackShipmentId),
        lineNo: Number(item.lineNo),
        drugId: Number(item.drugId),
        batchNo: String(item.batchNo ?? ''),
        qtyShipped: Number(item.qtyShipped),
      }

      if (
        Number.isNaN(parsed.shipmentId) ||
        Number.isNaN(parsed.lineNo) ||
        Number.isNaN(parsed.drugId) ||
        Number.isNaN(parsed.qtyShipped) ||
        parsed.batchNo.length === 0
      ) {
        return null
      }

      return parsed
    })
    .filter((item): item is ShipmentLineItem => item !== null)
}
