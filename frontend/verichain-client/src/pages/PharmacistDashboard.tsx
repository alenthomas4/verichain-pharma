import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, Truck, Boxes, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { authHeaders } from '@/lib/auth'
import { acceptShipment as acceptShipmentRequest } from '@/lib/shipmentAcceptance'
import { useFacility } from '../hooks/useFacility'
import ShipmentAcceptanceDialog from '../components/ShipmentAcceptanceDialog'
import type { Shipment } from '../types/shipment'
import type { InventoryRecord } from '../types/inventoryRecord'

type MeResponse = {
  userId: number
  username: string
  fullName: string
  email: string
  roles: string[]
  facilityId: number | null
  accountStatus: string
}

type DashboardErrorType = 'forbidden' | 'other' | null

function normalizeRole(role: string): string {
  return role.replace(/^ROLE_/, '')
}

function formatDate(ts: string | null): string {
  if (!ts) return '—'
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function profileRole(profile: MeResponse | null): string {
  if (!profile) return 'PHARMACIST'
  const normalized = profile.roles.map(normalizeRole)
  if (normalized.includes('PHARMACIST')) return 'PHARMACIST'
  return normalized[0] ?? 'PHARMACIST'
}

export default function PharmacistDashboard() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<MeResponse | null>(null)
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [inventory, setInventory] = useState<InventoryRecord[]>([])
  const [acceptingShipment, setAcceptingShipment] = useState<Shipment | null>(null)
  const [loading, setLoading] = useState(false)
  const [errorType, setErrorType] = useState<DashboardErrorType>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { facility, loading: loadingFacility } = useFacility(profile?.facilityId)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setErrorType(null)
    setErrorMessage(null)

    try {
      const [meRes, shipmentsRes, inventoryRes] = await Promise.all([
        fetch('/api/auth/me', { headers: authHeaders() }),
        fetch('/api/shipments', { headers: authHeaders() }),
        fetch('/api/inventory', { headers: authHeaders() }),
      ])

      const responses = [meRes, shipmentsRes, inventoryRes]
      if (responses.some((res) => res.status === 401)) {
        navigate('/login', { replace: true })
        return
      }

      if (responses.some((res) => res.status === 403)) {
        setErrorType('forbidden')
        return
      }

      if (!meRes.ok || !shipmentsRes.ok || !inventoryRes.ok) {
        throw new Error('Failed to load dashboard data.')
      }

      const meData = await meRes.json() as MeResponse
      const shipmentsData = await shipmentsRes.json() as unknown
      const inventoryData = await inventoryRes.json() as unknown

      setProfile(meData)
      setShipments(Array.isArray(shipmentsData) ? shipmentsData as Shipment[] : [])
      setInventory(Array.isArray(inventoryData) ? inventoryData as InventoryRecord[] : [])
    } catch (err) {
      setErrorType('other')
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-[16px] font-bold text-slate-800">Pharmacist Dashboard</h2>

        {loading && !profile ? (
          <div className="mt-4 space-y-2">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-4 w-36" />
          </div>
        ) : (
          <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-3">
            <p><span className="font-semibold text-slate-500">Full name:</span> {profile?.fullName ?? '—'}</p>
            <p><span className="font-semibold text-slate-500">Role:</span> {profileRole(profile)}</p>
            <p>
              <span className="font-semibold text-slate-500">Facility:</span>{' '}
              {profile?.facilityId == null
                ? '—'
                : loadingFacility
                  ? 'Loading facility...'
                  : facility
                    ? `${facility.name} (${facility.type})${facility.address ? ` • ${facility.address}` : ''}`
                    : `Facility ${profile.facilityId}`}
            </p>
          </div>
        )}

        {!loading && profile?.facilityId == null && (
          <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
            <AlertTriangle className="h-4 w-4" />
            No facility assigned.
          </div>
        )}
      </section>

      {errorType === 'forbidden' && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          You do not have access to this facility data.
        </div>
      )}

      {errorType === 'other' && errorMessage && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">Incoming Shipments</p>
            {loading ? <Skeleton className="mt-2 h-7 w-14" /> : <p className="mt-0.5 text-2xl font-bold text-slate-800">{shipments.length}</p>}
          </div>
        </div>

        <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">Inventory Records</p>
            {loading ? <Skeleton className="mt-2 h-7 w-14" /> : <p className="mt-0.5 text-2xl font-bold text-slate-800">{inventory.length}</p>}
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-[14px] font-bold text-slate-800">Incoming Shipments</h3>
        </div>

        <div className="grid grid-cols-[120px_1fr_120px_120px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['shipmentId', 'From', 'Status', 'Ship Date'].map((h) => (
            <span key={h} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="grid grid-cols-[120px_1fr_120px_120px] gap-4 border-b border-slate-100 px-5 py-3 last:border-0">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))
        ) : shipments.length === 0 ? (
          <p className="px-5 py-8 text-sm text-slate-400">No incoming shipments.</p>
        ) : (
          shipments.slice(0, 5).map((s) => (
            <div
              key={s.shipmentId}
              className="grid w-full grid-cols-[120px_1fr_120px_120px_110px] gap-4 border-b border-slate-100 px-5 py-3 text-left last:border-0 hover:bg-slate-50"
            >
              <button
                type="button"
                onClick={() => navigate('/shipments', { state: { selectedShipmentId: s.shipmentId } })}
                className="text-left"
              >
                <span className="text-[13px] font-semibold text-blue-600">{s.shipmentId}</span>
              </button>
              <span className="text-[13px] text-slate-700">{s.senderName ?? `Facility ${s.senderFacilityId}`}</span>
              <span className="text-[12px] text-slate-600">{s.shipmentStatus}</span>
              <span className="text-[12px] text-slate-500">{formatDate(s.shipTimestamp)}</span>
              {s.shipmentStatus === 'IN_TRANSIT' ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px] border-emerald-200 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50"
                  onClick={() => setAcceptingShipment(s)}
                >
                  Accept
                </Button>
              ) : (
                <span className="text-[11px] text-slate-400">—</span>
              )}
            </div>
          ))
        )}
      </section>

      <ShipmentAcceptanceDialog
        open={acceptingShipment != null}
        onOpenChange={(open) => {
          if (!open) setAcceptingShipment(null)
        }}
        shipment={acceptingShipment}
        onAccept={async ({ shipmentId, actualByLine }) => {
          const result = await acceptShipmentRequest({ shipmentId, actualByLine })
          if (!result.ok) {
            return { ok: false, error: result.error }
          }

          await loadDashboard()
          setAcceptingShipment(null)
          return { ok: true }
        }}
      />

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-[14px] font-bold text-slate-800">Inventory</h3>
        </div>

        <div className="grid grid-cols-[100px_1fr_120px_1fr] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['drugId', 'batchNo', 'actualQty', 'storageLocation'].map((h) => (
            <span key={h} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="grid grid-cols-[100px_1fr_120px_1fr] gap-4 border-b border-slate-100 px-5 py-3 last:border-0">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))
        ) : inventory.length === 0 ? (
          <p className="px-5 py-8 text-sm text-slate-400">No inventory records.</p>
        ) : (
          inventory.slice(0, 5).map((row) => (
            <div key={`${row.drugId}-${row.batchNo}-${row.storageLocation}`} className="grid grid-cols-[100px_1fr_120px_1fr] gap-4 border-b border-slate-100 px-5 py-3 last:border-0">
              <span className="text-[13px] text-slate-700">{row.drugId}</span>
              <span className="text-[13px] text-slate-700">{row.batchNo}</span>
              <span className="text-[13px] text-slate-700">{row.actualQty}</span>
              <span className="text-[13px] text-slate-700">{row.storageLocation}</span>
            </div>
          ))
        )}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" className="gap-1.5" onClick={loadDashboard}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
        <Button variant="outline" onClick={() => navigate('/shipments')}>View all shipments</Button>
        <Button variant="outline" onClick={() => navigate('/inventory')}>View all inventory</Button>
      </div>
    </div>
  )
}
