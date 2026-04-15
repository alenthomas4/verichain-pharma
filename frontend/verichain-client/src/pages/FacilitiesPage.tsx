import { useState } from 'react'
import {
  Building2,
  FlaskConical,
  Warehouse,
  Store,
  RefreshCw,
  Search,
  PlusCircle,
  Pencil,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useFacilities } from '../hooks/useFacilities'
import type { Facility, FacilityType } from '../types/facility'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import FacilityFormDialog from '../components/FacilityFormDialog'

// Helpers
const TYPE_CONFIG: Record<FacilityType, { label: string; dot: string; badge: string; icon: React.ReactNode }> = {
  pharmacy:           { label: 'Pharmacy',          dot: 'bg-blue-500',    badge: 'bg-blue-50   text-blue-700',    icon: <Store className="h-4 w-4" /> },
  warehouse:          { label: 'Warehouse',          dot: 'bg-amber-400',   badge: 'bg-amber-50  text-amber-700',  icon: <Warehouse className="h-4 w-4" /> },
  manufacturing_site: { label: 'Manufacturing Site', dot: 'bg-violet-500',  badge: 'bg-violet-50 text-violet-700', icon: <FlaskConical className="h-4 w-4" /> },
}

function TypeBadge({ type }: { type: FacilityType }) {
  const cfg = TYPE_CONFIG[type]
  if (!cfg) return <span className="text-[12px] text-slate-400">{type}</span>
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${cfg.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

// Stat card
interface StatCardProps {
  title: string
  value: number
  icon: React.ReactNode
  variant?: 'default' | 'info' | 'warning' | 'danger' | 'purple'
  loading: boolean
}

function StatCard({ title, value, icon, variant = 'default', loading }: StatCardProps) {
  const iconBg = {
    default: 'bg-slate-100  text-slate-500',
    info:    'bg-blue-50    text-blue-600',
    warning: 'bg-amber-50   text-amber-600',
    danger:  'bg-rose-50    text-rose-500',
    purple:  'bg-violet-50  text-violet-600',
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
          : <p className="mt-0.5 text-2xl font-bold text-slate-800">{value}</p>}
      </div>
    </div>
  )
}

// Row skeleton
function RowSkeleton() {
  return (
    <div className="grid grid-cols-[60px_1fr_1fr_150px_100px_100px] items-center gap-4 border-b border-slate-100 px-5 py-4">
      <Skeleton className="h-4 w-10 rounded" />
      <Skeleton className="h-4 w-36 rounded" />
      <Skeleton className="h-4 w-48 rounded" />
      <Skeleton className="h-5 w-28 rounded-full" />
      <Skeleton className="h-4 w-10 rounded" />
      <Skeleton className="h-6 w-16 rounded-md" />
    </div>
  )
}

// Delete confirm
function DeleteConfirm({ onConfirm, onCancel, loading }: { onConfirm: () => void; onCancel: () => void; loading?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] text-slate-500">Delete?</span>
      <button
        type="button"
        onClick={onConfirm}
        disabled={loading}
        className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
      >
        Yes
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
      >
        No
      </button>
    </div>
  )
}

// Filter tabs
type TypeFilter = 'ALL' | FacilityType

const FILTER_TABS: { key: TypeFilter; label: string }[] = [
  { key: 'ALL',               label: 'All' },
  { key: 'pharmacy',          label: 'Pharmacies' },
  { key: 'warehouse',         label: 'Warehouses' },
  { key: 'manufacturing_site', label: 'Manufacturing' },
]

// Page
export default function FacilitiesPage() {
  const { facilities, loading, error, addFacility, updateFacility, deleteFacility, refetch } = useFacilities()

  const [search, setSearch]               = useState('')
  const [typeFilter, setTypeFilter]       = useState<TypeFilter>('ALL')
  const [formOpen, setFormOpen]           = useState(false)
  const [editTarget, setEditTarget]       = useState<Facility | undefined>()
  const [deletingId, setDeletingId]       = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<number | null>(null)

  const count = (t: FacilityType) => facilities.filter(f => f.type === t).length

  const filtered = facilities.filter(f => {
    if (typeFilter !== 'ALL' && f.type !== typeFilter) return false
    const q = search.toLowerCase()
    return !q || f.name.toLowerCase().includes(q) || (f.address ?? '').toLowerCase().includes(q)
  })

  function openEdit(facility: Facility) {
    setEditTarget(facility)
    setFormOpen(true)
  }

  function openCreate() {
    setEditTarget(undefined)
    setFormOpen(true)
  }

  async function handleDelete(facilityId: number) {
    setDeletingId(facilityId)
    await deleteFacility(facilityId)
    setDeletingId(null)
    setPendingDelete(null)
  }

  return (
    <div className="space-y-6">

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard title="Total"          value={facilities.length}              icon={<Building2 className="h-5 w-5" />}    variant="default" loading={loading} />
        <StatCard title="Pharmacies"     value={count('pharmacy')}              icon={<Store className="h-5 w-5" />}        variant="info"    loading={loading} />
        <StatCard title="Warehouses"     value={count('warehouse')}             icon={<Warehouse className="h-5 w-5" />}    variant="warning" loading={loading} />
        <StatCard title="Manufacturing"  value={count('manufacturing_site')}    icon={<FlaskConical className="h-5 w-5" />} variant="purple"  loading={loading} />
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          {/* Type filter tabs */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {FILTER_TABS.map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTypeFilter(tab.key)}
                className={[
                  'rounded-lg px-3 py-1 text-[12px] font-semibold transition-colors',
                  typeFilter === tab.key
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700',
                ].join(' ')}
              >
                {tab.label}
                {tab.key !== 'ALL' && !loading && (
                  <span className="ml-1.5 text-[10px] opacity-60">
                    {count(tab.key as FacilityType)}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search facilities…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-8 w-48 pl-8 text-[13px]"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={refetch}
              className="h-8 gap-1.5 border-blue-200 text-[12px] text-blue-700 hover:border-blue-300 hover:bg-blue-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
            <Button
              size="sm"
              onClick={openCreate}
              className="h-8 gap-1.5 bg-blue-600 text-[12px] text-white hover:bg-blue-700"
            >
              <PlusCircle className="h-3.5 w-3.5" /> New Facility
            </Button>
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[60px_1fr_1fr_150px_100px_100px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['ID', 'Name', 'Address', 'Type', 'Company', 'Actions'].map((h, i) => (
            <span key={i} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 px-5 py-8 text-sm text-rose-500">
            <XCircle className="h-4 w-4 shrink-0" />{error}
          </div>
        )}

        {/* Skeletons */}
        {loading && !error && Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)}

        {/* Empty */}
        {!loading && !error && filtered.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            No facilities found{search ? ` for "${search}"` : ''}.
          </p>
        )}

        {/* Rows */}
        {!loading && !error && filtered.map(f => (
          <div
            key={f.facilityId}
            className="grid grid-cols-[60px_1fr_1fr_150px_100px_100px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 hover:bg-slate-50 transition-colors"
          >
            <span className="font-mono text-[12px] font-semibold text-blue-600">
              #{String(f.facilityId).padStart(3, '0')}
            </span>

            <span className="text-[13px] font-medium text-slate-800 truncate">{f.name}</span>

            <span className="text-[13px] text-slate-500 truncate">{f.address ?? '—'}</span>

            <TypeBadge type={f.type} />

            <span className="text-[13px] text-slate-500">#{f.pCompanyId}</span>

            {pendingDelete === f.facilityId ? (
              <DeleteConfirm
                onConfirm={() => handleDelete(f.facilityId!)}
                onCancel={() => setPendingDelete(null)}
                loading={deletingId === f.facilityId}
              />
            ) : (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-400 hover:text-blue-600"
                  onClick={() => openEdit(f)}
                  aria-label={`Edit ${f.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-400 hover:text-rose-500"
                  onClick={() => setPendingDelete(f.facilityId!)}
                  aria-label={`Delete ${f.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <FacilityFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        facility={editTarget}
        addFacility={addFacility}
        updateFacility={updateFacility}
      />
    </div>
  )
}
