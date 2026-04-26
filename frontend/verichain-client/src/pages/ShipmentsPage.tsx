import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Truck,
  Clock,
  PackageCheck,
  XCircle,
  RefreshCw,
  Search,
  ArrowRight,
  PlusCircle,
} from 'lucide-react'
import { useShipments } from '../hooks/useShipments'
import { useFacilities } from '../hooks/useFacilities'
import { useDrugs } from '../hooks/useDrugs'
import { useDrugBatches } from '../hooks/useDrugBatches'
import type { Shipment, ShipmentStatus } from '../types/shipment'
import type { Facility } from '../types/facility'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { authHeaders, getStoredAuth, handleUnauthorized } from '@/lib/auth'
import NewShipmentDialog from '../components/NewShipmentDialog'

type ShipmentLineItem = {
  shipmentId: number
  lineNo: number
  drugId: number
  batchNo: string
  qtyShipped: number
}

// Helpers

function formatDate(ts: string | null) {
  if (!ts) return '—'
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function shipmentId(id: number) {
  return `#SH-${String(id).padStart(5, '0')}`
}

// Status config

const STATUS_CONFIG: Record<ShipmentStatus, { label: string; dot: string; badge: string }> = {
  PENDING:    { label: 'Pending',    dot: 'bg-amber-400',   badge: 'bg-amber-50  text-amber-700'   },
  IN_TRANSIT: { label: 'In Transit', dot: 'bg-blue-500',    badge: 'bg-blue-50   text-blue-700'    },
  DELIVERED:  { label: 'Delivered',  dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700' },
  DELAYED:    { label: 'Delayed',    dot: 'bg-orange-400',  badge: 'bg-orange-50 text-orange-700'  },
  CANCELLED:  { label: 'Cancelled',  dot: 'bg-rose-400',    badge: 'bg-rose-50   text-rose-700'    },
}

// Summary card

interface StatCardProps {
  title: string
  value: number
  icon: React.ReactNode
  variant?: 'default' | 'warning' | 'info' | 'success' | 'danger'
  loading: boolean
}

function StatCard({ title, value, icon, variant = 'default', loading }: StatCardProps) {
  const iconBg = {
    default: 'bg-slate-100 text-slate-500',
    warning: 'bg-amber-50  text-amber-600',
    info:    'bg-blue-50   text-blue-600',
    success: 'bg-emerald-50 text-emerald-600',
    danger:  'bg-rose-50   text-rose-500',
  }[variant]

  return (
    <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
        {icon}
      </div>
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>
        {loading
          ? <Skeleton className="mt-1.5 h-7 w-12 rounded-md" />
          : <p className="mt-0.5 text-2xl font-bold text-slate-800">{value}</p>
        }
      </div>
    </div>
  )
}

// Tracking progress bar

function TrackingBar({ status }: { status: ShipmentStatus }) {
  const steps: ShipmentStatus[] = ['PENDING', 'IN_TRANSIT', 'DELIVERED']
  const activeIndex = (status === 'CANCELLED' || status === 'DELAYED') ? -1 : steps.indexOf(status)

  return (
    <div className="flex items-center gap-1">
      {steps.map((step, i) => (
        <div key={step} className="flex items-center gap-1">
          <div
            className={`h-2 w-2 rounded-full transition-colors ${
              status === 'CANCELLED'
                ? 'bg-rose-300'
                : status === 'DELAYED'
                  ? 'bg-orange-300'
                  : i <= activeIndex
                    ? 'bg-emerald-500'
                    : 'bg-slate-200'
            }`}
          />
          {i < steps.length - 1 && (
            <div
              className={`h-0.5 w-4 transition-colors ${
                status === 'CANCELLED'
                  ? 'bg-rose-200'
                  : status === 'DELAYED'
                    ? 'bg-orange-200'
                    : i < activeIndex
                      ? 'bg-emerald-500'
                      : 'bg-slate-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  )
}

// Status badge

function StatusBadge({ status }: { status: ShipmentStatus }) {
  const { label, dot, badge } = STATUS_CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  )
}

// Row skeleton

function RowSkeleton() {
  return (
    <div className="grid grid-cols-[130px_1fr_110px_120px_100px_116px] items-center gap-4 border-b border-slate-100 px-5 py-4">
      <Skeleton className="h-4 w-24 rounded" />
      <Skeleton className="h-4 w-40 rounded" />
      <Skeleton className="h-6 w-20 rounded-full" />
      <Skeleton className="h-3 w-28 rounded" />
      <Skeleton className="h-4 w-16 rounded" />
      <Skeleton className="h-6 w-6 rounded-md" />
    </div>
  )
}

// Filter tabs

type FilterStatus = 'ALL' | ShipmentStatus

const FILTER_TABS: { key: FilterStatus; label: string }[] = [
  { key: 'ALL',        label: 'All' },
  { key: 'PENDING',    label: 'Pending' },
  { key: 'IN_TRANSIT', label: 'In Transit' },
  { key: 'DELIVERED',  label: 'Delivered' },
  { key: 'DELAYED',    label: 'Delayed' },
  { key: 'CANCELLED',  label: 'Cancelled' },
]

// Page

export default function ShipmentsPage() {
  const { shipments, loading, error, createShipmentWithItems, acceptShipment, refetch } = useShipments()
  const { facilities } = useFacilities()
  const { drugs } = useDrugs()
  const { batches } = useDrugBatches()
  const location = useLocation()
  const navigate = useNavigate()
  const openFromState = Boolean((location.state as { openCreate?: boolean } | null)?.openCreate)
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('ALL')
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(openFromState)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [acceptSubmitting, setAcceptSubmitting] = useState(false)
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const [shipmentItems, setShipmentItems] = useState<ShipmentLineItem[]>([])
  const [actualByLine, setActualByLine] = useState<Record<number, number>>({})

  useEffect(() => {
    const state = location.state as { openCreate?: boolean } | null
    if (!state?.openCreate) return

    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    const state = location.state as { selectedShipmentId?: number } | null
    if (!state?.selectedShipmentId) return

    const target = shipments.find((s) => s.shipmentId === state.selectedShipmentId)
    if (!target) return

    void openShipmentDetails(target)
    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate, shipments])

  const count = (s: ShipmentStatus) => shipments.filter(x => x.shipmentStatus === s).length

  const filtered = shipments.filter(s => {
    const matchesStatus = activeFilter === 'ALL' || s.shipmentStatus === activeFilter
    const q = search.toLowerCase()
    const matchesSearch =
      !q ||
      shipmentId(s.shipmentId).toLowerCase().includes(q) ||
      (s.senderName ?? '').toLowerCase().includes(q) ||
      (s.receiverName ?? '').toLowerCase().includes(q)
    return matchesStatus && matchesSearch
  })

  const drugNameById = new Map(drugs.map((d) => [d.drugId, d.drugName]))
  const normalizedRoles = [getStoredAuth()?.role, ...(getStoredAuth()?.user?.roles ?? [])]
    .filter((r): r is string => Boolean(r))
    .map((r) => r.replace(/^ROLE_/, '').toUpperCase())
  const isPharmacist = normalizedRoles.includes('PHARMACIST')

  async function openShipmentDetails(shipment: Shipment) {
    setSelectedShipment(shipment)
    setDetailsOpen(true)
    setDetailsLoading(true)
    setDetailsError(null)
    setShipmentItems([])
    setActualByLine({})

    try {
      const items = await fetchShipmentItems(shipment.shipmentId)
      setShipmentItems(items)
      const defaults: Record<number, number> = {}
      items.forEach((item) => {
        defaults[item.lineNo] = item.qtyShipped
      })
      setActualByLine(defaults)
    } catch (err) {
      setDetailsError(err instanceof Error ? err.message : 'Failed to load shipment items')
    } finally {
      setDetailsLoading(false)
    }
  }

  async function handleAcceptShipment() {
    if (!selectedShipment) return

    setAcceptSubmitting(true)
    const result = await acceptShipment(selectedShipment.shipmentId, actualByLine)
    setAcceptSubmitting(false)

    if (!result.ok) {
      setDetailsError(result.error ?? 'Failed to accept shipment')
      return
    }

    await refetch()
    setDetailsOpen(false)
  }

  const mismatchCount = shipmentItems.filter(
    (item) => (actualByLine[item.lineNo] ?? 0) !== item.qtyShipped,
  ).length

  return (
    <div className="space-y-6">

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard title="Total Shipments" value={shipments.length} icon={<Truck className="h-5 w-5" />}              loading={loading} />
        <StatCard title="Pending"         value={count('PENDING')}    icon={<Clock className="h-5 w-5" />}            variant="warning" loading={loading} />
        <StatCard title="In Transit"      value={count('IN_TRANSIT')} icon={<ArrowRight className="h-5 w-5" />}       variant="info"    loading={loading} />
        <StatCard title="Delivered"       value={count('DELIVERED')}  icon={<PackageCheck className="h-5 w-5" />}     variant="success" loading={loading} />
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Card header: filters + search */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          {/* Status tabs */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {FILTER_TABS.map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFilter(tab.key)}
                className={[
                  'rounded-lg px-3 py-1 text-[12px] font-semibold transition-colors',
                  activeFilter === tab.key
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700',
                ].join(' ')}
              >
                {tab.label}
                {tab.key !== 'ALL' && !loading && (
                  <span className="ml-1.5 text-[10px] opacity-60">
                    {count(tab.key as ShipmentStatus)}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search + refresh */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search shipments..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-8 w-52 pl-8 text-[13px]"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={refetch}
              className="h-8 gap-1.5 border-blue-200 text-[12px] text-blue-700 hover:border-blue-300 hover:bg-blue-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            {!isPharmacist && (
              <Button
                size="sm"
                onClick={() => setDialogOpen(true)}
                className="h-8 gap-1.5 bg-blue-600 text-[12px] text-white hover:bg-blue-700"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                New Shipment
              </Button>
            )}
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[130px_1fr_110px_120px_100px_116px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['Shipment ID', 'Route', 'Status', 'Progress', 'Date', ''].map((h, i) => (
            <span key={i} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {/* Body */}
        {error && (
          <div className="flex items-center gap-2 px-5 py-8 text-sm text-rose-500">
            <XCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading && !error && (
          <>
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </>
        )}

        {!loading && !error && filtered.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            No shipments found{search ? ` for "${search}"` : ''}.
          </p>
        )}

        {!loading && !error && filtered.map(s => (
          <ShipmentRow
            key={s.shipmentId}
            shipment={s}
            facilities={facilities}
            onOpenDetails={() => void openShipmentDetails(s)}
            onAccept={isPharmacist && s.shipmentStatus === 'IN_TRANSIT' ? () => void openShipmentDetails(s) : undefined}
          />
        ))}
      </div>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="flex flex-col w-[min(95vw,760px)] max-w-[760px] max-h-[85vh] p-0 gap-0">
          <DialogHeader className="px-6 pt-6 pb-4 shrink-0">
            <DialogTitle>
              Shipment {selectedShipment ? shipmentId(selectedShipment.shipmentId) : ''} Items
            </DialogTitle>
            <DialogDescription>
              View drugs and quantities included in this shipment.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 pb-2">
            {detailsLoading && (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            )}

            {!detailsLoading && detailsError && (
              <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {detailsError}
              </p>
            )}

            {!detailsLoading && !detailsError && shipmentItems.length === 0 && (
              <p className="text-sm text-slate-500">No shipment items found.</p>
            )}

            {!detailsLoading && !detailsError && shipmentItems.length > 0 && (
              <div className="rounded-lg border border-slate-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="py-2 px-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 w-12">Line</th>
                      <th className="py-2 px-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Drug</th>
                      <th className="py-2 px-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Batch</th>
                      <th className="py-2 px-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Expected</th>
                      <th className="py-2 px-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Actual</th>
                      <th className="py-2 px-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shipmentItems.map((item) => (
                      <tr
                        key={`${item.shipmentId}-${item.lineNo}`}
                        className="border-b border-slate-100 last:border-0 text-slate-700"
                      >
                        <td className="py-2.5 px-3 font-medium text-slate-600">{item.lineNo}</td>
                        <td className="py-2.5 px-3">{drugNameById.get(item.drugId) ?? `Drug ${item.drugId}`}</td>
                        <td className="py-2.5 px-3 font-mono text-blue-600">{item.batchNo}</td>
                        <td className="py-2.5 px-3">{item.qtyShipped}</td>
                        <td className="py-2.5 px-3">
                          {isPharmacist && selectedShipment?.shipmentStatus === 'IN_TRANSIT' ? (
                            <input
                              type="number"
                              min={0}
                              value={actualByLine[item.lineNo] ?? 0}
                              onChange={(e) => {
                                const raw = Number(e.target.value)
                                setActualByLine((prev) => ({
                                  ...prev,
                                  [item.lineNo]: Number.isNaN(raw) ? 0 : raw,
                                }))
                              }}
                              className="h-8 w-20 rounded-md border border-slate-200 px-2 text-sm"
                            />
                          ) : (
                            <span>{actualByLine[item.lineNo] ?? item.qtyShipped}</span>
                          )}
                        </td>
                        <td className={`py-2.5 px-3 font-medium ${(actualByLine[item.lineNo] ?? item.qtyShipped) === item.qtyShipped ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {(actualByLine[item.lineNo] ?? item.qtyShipped) === item.qtyShipped ? 'Match' : 'Mismatch'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {isPharmacist && selectedShipment?.shipmentStatus === 'IN_TRANSIT' && !detailsLoading && !detailsError && shipmentItems.length > 0 && (
            <div className="shrink-0 flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3 text-sm">
              <span className={mismatchCount === 0 ? 'text-emerald-700' : 'text-amber-700'}>
                {mismatchCount === 0
                  ? 'All counts verified. Ready to accept shipment.'
                  : `${mismatchCount} line item(s) do not match expected quantity.`}
              </span>
              <Button onClick={() => void handleAcceptShipment()} disabled={acceptSubmitting} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                {acceptSubmitting ? 'Accepting...' : 'Accept'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <NewShipmentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        createShipmentWithItems={createShipmentWithItems}
        facilities={facilities}
        drugs={drugs}
        batches={batches}
      />
    </div>
  )
}

// Row

function ShipmentRow({
  shipment,
  facilities,
  onOpenDetails,
  onAccept,
}: {
  shipment: Shipment
  facilities: Facility[]
  onOpenDetails: () => void
  onAccept?: () => void
}) {
  const facilityName = (id: number, name: string | null) =>
    name ?? facilities.find(f => f.facilityId === id)?.name ?? `#${id}`
  const from = facilityName(shipment.senderFacilityId, shipment.senderName)
  const to   = facilityName(shipment.receiverFacilityId, shipment.receiverName)

  return (
    <div className="grid grid-cols-[130px_1fr_110px_120px_100px_116px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 hover:bg-slate-50 transition-colors">
      <span className="font-mono text-[12px] font-semibold text-blue-600">
        {shipmentId(shipment.shipmentId)}
      </span>

      <div className="min-w-0 text-[13px] leading-snug">
        <span className="font-medium text-slate-800">{from}</span>
        <span className="mx-1.5 text-slate-300">→</span>
        <span className="text-slate-500">{to}</span>
      </div>

      <StatusBadge status={shipment.shipmentStatus} />

      <TrackingBar status={shipment.shipmentStatus} />

      <span className="text-[12px] text-slate-400">
        {formatDate(shipment.shipTimestamp)}
      </span>

      <div className="flex items-center gap-1">
        {onAccept && (
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-[11px] border-emerald-200 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50"
            onClick={onAccept}
          >
            Accept
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-slate-400 hover:text-slate-700"
          onClick={onOpenDetails}
          aria-label={`View ${shipmentId(shipment.shipmentId)} items`}
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}

async function fetchShipmentItems(shipmentId: number): Promise<ShipmentLineItem[]> {
  const endpoints = [
    `/api/shipments/${shipmentId}/items`,
    `/api/shipment-items/shipment/${shipmentId}`,
    `/api/shipmentitems/shipment/${shipmentId}`,
    `/api/shipment-items?shipmentId=${shipmentId}`,
    `/api/shipmentitems?shipmentId=${shipmentId}`,
  ]

  const collectionEndpoints = ['/api/shipment-items', '/api/shipmentitems']

  const endpointErrors: string[] = []

  for (const endpoint of endpoints) {
    const res = await fetch(endpoint, { headers: authHeaders() })

    if (res.ok) {
      const data = await res.json() as unknown
      const items = normalizeShipmentItems(data)
      if (items.length > 0) return items
    }

    if (res.status === 401) {
      handleUnauthorized()
      throw new Error('Session expired. Please sign in again.')
    }

    if (res.status !== 404) {
      endpointErrors.push(`${endpoint} -> ${res.status}`)
    }
  }

  for (const endpoint of collectionEndpoints) {
    const res = await fetch(endpoint, { headers: authHeaders() })

    if (res.ok) {
      const data = await res.json() as unknown
      const items = normalizeShipmentItems(data)
      const filtered = items.filter((item) => Number(item.shipmentId) === shipmentId)
      if (filtered.length > 0) return filtered
    }

    if (res.status === 401) {
      handleUnauthorized()
      throw new Error('Session expired. Please sign in again.')
    }

    if (res.status !== 404) {
      endpointErrors.push(`${endpoint} -> ${res.status}`)
    }
  }

  if (endpointErrors.length > 0) {
    throw new Error(`Failed to load shipment items. Endpoint errors: ${endpointErrors.join(' | ')}`)
  }

  throw new Error('Shipment item endpoint not found. Please check backend route.')
}

function normalizeShipmentItems(data: unknown): ShipmentLineItem[] {
  if (!Array.isArray(data)) return []

  return data
    .map((raw) => {
      if (!raw || typeof raw !== 'object') return null
      const item = raw as Record<string, unknown>

      const parsed: ShipmentLineItem = {
        shipmentId: Number(item.shipmentId),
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
