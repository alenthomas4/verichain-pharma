import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, Truck, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { authHeaders } from '@/lib/auth'
import { useFacility } from '../hooks/useFacility'
import type { Shipment } from '../types/shipment'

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

const WAREHOUSE_ROLES = new Set(['WAREHOUSE_MGR', 'MANUFACTURER'])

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

function roleLabel(profile: MeResponse | null): string {
  if (!profile) return 'WAREHOUSE_MGR'
  const normalized = profile.roles.map(normalizeRole)
  return normalized.find((r) => WAREHOUSE_ROLES.has(r)) || normalized[0] || 'WAREHOUSE_MGR'
}

export default function WarehouseDashboard() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<MeResponse | null>(null)
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [loading, setLoading] = useState(false)
  const [errorType, setErrorType] = useState<DashboardErrorType>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { facility, loading: loadingFacility } = useFacility(profile?.facilityId)

  const fetchWarehouseShipments = useCallback(async (facilityId: number | null): Promise<Shipment[]> => {
    const warehouseEndpoints = [
      '/api/warehouse/me/shipments/with-facilities',
      '/api/warehouse/me/shipments',
    ]

    for (const endpoint of warehouseEndpoints) {
      const res = await fetch(endpoint, { headers: authHeaders() })
      if (res.ok) {
        const data = await res.json() as unknown
        return Array.isArray(data) ? data as Shipment[] : []
      }
      if (res.status === 401) throw new Error('HTTP_401')
      // Any other failure (403, 404, 500) — try the next endpoint then fall back
    }

    // Warehouse-specific endpoints not available for this role — fall back to
    // the general shipments list filtered by this user's facility.
    if (!facilityId) return []

    const res = await fetch('/api/shipments', { headers: authHeaders() })
    if (res.status === 401) throw new Error('HTTP_401')
    if (!res.ok) throw new Error(`Failed to load shipments (${res.status})`)

    const data = await res.json() as unknown
    if (!Array.isArray(data)) return []
    return (data as Shipment[]).filter(
      (s) => s.senderFacilityId === facilityId || s.receiverFacilityId === facilityId,
    )
  }, [])

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setErrorType(null)
    setErrorMessage(null)

    try {
      const meRes = await fetch('/api/auth/me', { headers: authHeaders() })

      if (meRes.status === 401) {
        navigate('/login', { replace: true })
        return
      }

      if (meRes.status === 403) {
        setErrorType('forbidden')
        return
      }

      if (!meRes.ok) {
        throw new Error(`Failed to load profile (${meRes.status})`)
      }

      const me = await meRes.json() as MeResponse
      const activeRole = me.roles.map(normalizeRole).find((r) => WAREHOUSE_ROLES.has(r))
      if (!activeRole) {
        setErrorType('forbidden')
        return
      }

      setProfile(me)
      const outbound = await fetchWarehouseShipments(me.facilityId)
      setShipments(outbound)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load dashboard data.'
      if (message === 'HTTP_401') {
        navigate('/login', { replace: true })
        return
      }
      if (message === 'HTTP_403') {
        setErrorType('forbidden')
        return
      }
      setErrorType('other')
      setErrorMessage(message)
    } finally {
      setLoading(false)
    }
  }, [fetchWarehouseShipments, navigate])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-[16px] font-bold text-slate-800">Warehouse Dashboard</h2>

        {loading && !profile ? (
          <div className="mt-4 space-y-2">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-4 w-36" />
          </div>
        ) : (
          <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-3">
            <p><span className="font-semibold text-slate-500">Full name:</span> {profile?.fullName ?? '—'}</p>
            <p><span className="font-semibold text-slate-500">Role:</span> {roleLabel(profile)}</p>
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
            No facility assigned to this account.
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
            <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">Outbound Shipments</p>
            {loading ? <Skeleton className="mt-2 h-7 w-14" /> : <p className="mt-0.5 text-2xl font-bold text-slate-800">{shipments.length}</p>}
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-[14px] font-bold text-slate-800">Outbound Shipments</h3>
        </div>

        <div className="grid grid-cols-[120px_1fr_120px_120px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['Shipment ID', 'To', 'Status', 'Ship Date'].map((h) => (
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
          <p className="px-5 py-8 text-sm text-slate-400">No outbound shipments.</p>
        ) : (
          shipments.slice(0, 5).map((s) => (
            <div key={s.shipmentId} className="grid grid-cols-[120px_1fr_120px_120px] gap-4 border-b border-slate-100 px-5 py-3 last:border-0">
              <span className="text-[13px] font-semibold text-blue-600">#{String(s.shipmentId).padStart(5, '0')}</span>
              <span className="text-[13px] text-slate-700">{s.receiverName ?? `Facility ${s.receiverFacilityId}`}</span>
              <span className="text-[12px] text-slate-600">{s.shipmentStatus}</span>
              <span className="text-[12px] text-slate-500">{formatDate(s.shipTimestamp)}</span>
            </div>
          ))
        )}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" className="gap-1.5" onClick={loadDashboard}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
        <Button variant="outline" onClick={() => navigate('/shipments', { state: { openCreate: true } })}>
          Create Shipment
        </Button>
        <Button variant="outline" onClick={() => navigate('/shipments')}>
          View all shipments
        </Button>
      </div>
    </div>
  )
}
