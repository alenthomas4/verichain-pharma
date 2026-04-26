import { useState } from 'react'
import {
  Package,
  AlertTriangle,
  MapPin,
  RefreshCw,
  Search,
  PlusCircle,
  Pencil,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useInventoryRecord } from '../hooks/useInventoryRecord'
import { useDrugs } from '../hooks/useDrugs'
import type { InventoryRecord } from '../types/inventoryRecord'
import type { Drug } from '../types/drug'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import InventoryRecordFormDialog from '../components/InventoryRecordFormDialog'

// Helpers
function formatDate(ts: string | null) {
  if (!ts) return '—'
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function drugLabel(d: Drug): string {
  return [d.drugName, d.strength].filter(Boolean).join(' ')
}

function recordKey(r: InventoryRecord) {
  return `${r.storageLocation}__${r.drugId}__${r.batchNo}`
}

// Stat card
interface StatCardProps {
  title: string
  value: number
  icon: React.ReactNode
  variant?: 'default' | 'info' | 'warning' | 'danger'
  loading: boolean
}

function StatCard({ title, value, icon, variant = 'default', loading }: StatCardProps) {
  const iconBg = {
    default: 'bg-slate-100  text-slate-500',
    info:    'bg-blue-50    text-blue-600',
    warning: 'bg-amber-50   text-amber-600',
    danger:  'bg-rose-50    text-rose-500',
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
    <div className="grid grid-cols-[1fr_1fr_130px_70px_80px_110px_90px_140px] items-center gap-4 border-b border-slate-100 px-5 py-4">
      <Skeleton className="h-4 w-32 rounded" />
      <Skeleton className="h-4 w-36 rounded" />
      <Skeleton className="h-4 w-24 rounded" />
      <Skeleton className="h-4 w-10 rounded" />
      <Skeleton className="h-4 w-10 rounded" />
      <Skeleton className="h-5 w-16 rounded-full" />
      <Skeleton className="h-4 w-20 rounded" />
      <Skeleton className="h-6 w-7 rounded-md" />
    </div>
  )
}

// Discrepancy badge
function DiscrepancyBadge({ actual, expected }: { actual: number; expected: number }) {
  if (actual === expected) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        OK
      </span>
    )
  }
  const diff = actual - expected
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
      {diff > 0 ? `+${diff}` : diff}
    </span>
  )
}

// Filter types
type DiscrepancyFilter = 'ALL' | 'OK' | 'DISCREPANCY'

const FILTER_TABS: { key: DiscrepancyFilter; label: string }[] = [
  { key: 'ALL',         label: 'All' },
  { key: 'OK',          label: 'OK' },
  { key: 'DISCREPANCY', label: 'Discrepancies' },
]

// Page
export default function InventoryPage() {
  const { records, loading, error, addRecord, updateRecord, deleteRecord, refetch } = useInventoryRecord()
  const { drugs } = useDrugs()

  const [search, setSearch]               = useState('')
  const [filter, setFilter]               = useState<DiscrepancyFilter>('ALL')
  const [locationFilter, setLocationFilter] = useState<string>('ALL')
  const [formOpen, setFormOpen]           = useState(false)
  const [editTarget, setEditTarget]       = useState<InventoryRecord | undefined>()
  const [deletingKey, setDeletingKey]     = useState<string | null>(null)
  const [pendingDeleteKey, setPendingDeleteKey] = useState<string | null>(null)

  const drugMap = new Map(drugs.map(d => [d.drugId, d]))
  const locations = Array.from(new Set(records.map(r => r.storageLocation))).sort()

  const discrepancies = records.filter(r => r.actualQty !== r.expectedQty).length

  const filtered = records.filter(r => {
    if (locationFilter !== 'ALL' && r.storageLocation !== locationFilter) return false
    if (filter === 'OK' && r.actualQty !== r.expectedQty) return false
    if (filter === 'DISCREPANCY' && r.actualQty === r.expectedQty) return false
    const q = search.toLowerCase()
    const drug = drugMap.get(r.drugId)
    return (
      !q ||
      r.storageLocation.toLowerCase().includes(q) ||
      r.batchNo.toLowerCase().includes(q) ||
      (drug ? drugLabel(drug).toLowerCase().includes(q) : String(r.drugId).includes(q))
    )
  })

  function openEdit(record: InventoryRecord) {
    setEditTarget(record)
    setFormOpen(true)
  }

  function openCreate() {
    setEditTarget(undefined)
    setFormOpen(true)
  }

  async function handleDelete(record: InventoryRecord) {
    const key = recordKey(record)
    setDeletingKey(key)
    await deleteRecord(record.storageLocation, record.drugId, record.batchNo)
    setDeletingKey(null)
    setPendingDeleteKey(null)
  }

  return (
    <div className="space-y-6">

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard title="Total Records"   value={records.length}                                          icon={<Package className="h-5 w-5" />}       variant="info"    loading={loading} />
        <StatCard title="Discrepancies"   value={discrepancies}                                           icon={<AlertTriangle className="h-5 w-5" />}  variant="danger"  loading={loading} />
        <StatCard title="Locations"       value={locations.length}                                        icon={<MapPin className="h-5 w-5" />}         variant="default" loading={loading} />
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          {/* Discrepancy filter tabs */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {FILTER_TABS.map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={[
                  'rounded-lg px-3 py-1 text-[12px] font-semibold transition-colors',
                  filter === tab.key
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700',
                ].join(' ')}
              >
                {tab.label}
                {tab.key === 'DISCREPANCY' && !loading && discrepancies > 0 && (
                  <span className="ml-1.5 text-[10px] text-rose-500">{discrepancies}</span>
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Location filter */}
            <select
              value={locationFilter}
              onChange={e => setLocationFilter(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[12px] text-slate-700 outline-none focus:border-blue-500"
              aria-label="Filter by location"
            >
              <option value="ALL">All Locations</option>
              {locations.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>

            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search records…"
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
              <PlusCircle className="h-3.5 w-3.5" /> New Record
            </Button>
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[1fr_1fr_130px_70px_80px_110px_90px_140px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['Location', 'Drug', 'Batch No', 'Actual', 'Expected', 'Discrepancy', 'Last Count', ''].map((h, i) => (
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
            No records found{search ? ` for "${search}"` : ''}.
          </p>
        )}

        {/* Rows */}
        {!loading && !error && filtered.map(r => {
          const drug = drugMap.get(r.drugId)
          return (
            <div
              key={recordKey(r)}
              className="grid grid-cols-[1fr_1fr_130px_70px_80px_110px_90px_140px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 hover:bg-slate-50 transition-colors"
            >
              <span className="text-[13px] font-medium text-slate-800 truncate">
                {r.storageLocation}
              </span>

              <span className="text-[13px] text-slate-700 truncate">
                {drug ? drugLabel(drug) : `Drug ${r.drugId}`}
              </span>

              <span className="font-mono text-[12px] font-semibold text-blue-600 truncate">
                {r.batchNo}
              </span>

              <span className={`text-[13px] font-semibold ${r.actualQty !== r.expectedQty ? 'text-rose-600' : 'text-slate-800'}`}>
                {r.actualQty.toLocaleString()}
              </span>

              <span className="text-[13px] text-slate-500">
                {r.expectedQty.toLocaleString()}
              </span>

              <DiscrepancyBadge actual={r.actualQty} expected={r.expectedQty} />

              <span className="text-[12px] text-slate-400">{formatDate(r.lastCountTimestamp)}</span>

              {pendingDeleteKey === recordKey(r) ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleDelete(r)}
                    disabled={deletingKey === recordKey(r)}
                    className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteKey(null)}
                    className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    No
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-slate-400 hover:text-blue-600"
                    onClick={() => openEdit(r)}
                    aria-label={`Edit ${r.batchNo}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-slate-400 hover:text-rose-500"
                    onClick={() => setPendingDeleteKey(recordKey(r))}
                    aria-label={`Delete ${r.batchNo}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <InventoryRecordFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        record={editTarget}
        drugs={drugs}
        addRecord={addRecord}
        updateRecord={updateRecord}
      />
    </div>
  )
}
