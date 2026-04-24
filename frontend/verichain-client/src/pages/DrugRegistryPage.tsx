import { useState } from 'react'
import {
  FlaskConical,
  Layers,
  AlertTriangle,
  CalendarX,
  RefreshCw,
  Search,
  PlusCircle,
  Pencil,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useDrugs } from '../hooks/useDrugs'
import { useDrugBatches } from '../hooks/useDrugBatches'
import type { Drug } from '../types/drug'
import type { DrugBatch } from '../types/drugBatch'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import DrugFormDialog from '../components/DrugFormDialog'
import DrugBatchFormDialog from '../components/DrugBatchFormDialog'

// ─ Helpers ──────────────────────────────────────────────────────────────────
export function formatDate(d: string | null | undefined): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** Classify batch expiry relative to today */
export type ExpiryStatus = 'EXPIRED' | 'EXPIRING_SOON' | 'VALID' | 'UNKNOWN'

export function getExpiryStatus(expiryDate?: string): ExpiryStatus {
  if (!expiryDate) return 'UNKNOWN'
  const exp  = new Date(expiryDate)
  const now  = new Date()
  const soon = new Date()
  soon.setDate(now.getDate() + 30)
  if (exp < now)   return 'EXPIRED'
  if (exp <= soon) return 'EXPIRING_SOON'
  return 'VALID'
}

export function drugLabel(d: Drug): string {
  return [d.drugName, d.strength].filter(Boolean).join(' ')
}

// ─ Stat card ────────────────────────────────────────────────────────────────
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

// ─ Row skeleton ─────────────────────────────────────────────────────────────
function DrugRowSkeleton() {
  return (
    <div className="grid grid-cols-[60px_1fr_120px_100px_80px] items-center gap-4 border-b border-slate-100 px-5 py-4">
      <Skeleton className="h-4 w-10 rounded" />
      <Skeleton className="h-4 w-40 rounded" />
      <Skeleton className="h-4 w-20 rounded" />
      <Skeleton className="h-5 w-16 rounded-full" />
      <Skeleton className="h-6 w-16 rounded-md" />
    </div>
  )
}

function BatchRowSkeleton() {
  return (
    <div className="grid grid-cols-[130px_1fr_110px_110px_80px_80px] items-center gap-4 border-b border-slate-100 px-5 py-4">
      <Skeleton className="h-4 w-24 rounded" />
      <Skeleton className="h-4 w-36 rounded" />
      <Skeleton className="h-4 w-24 rounded" />
      <Skeleton className="h-5 w-20 rounded-full" />
      <Skeleton className="h-4 w-12 rounded" />
      <Skeleton className="h-6 w-16 rounded-md" />
    </div>
  )
}

// ─ Expiry badge ─────────────────────────────────────────────────────────────
const EXPIRY_CONFIG: Record<ExpiryStatus, { label: string; dot: string; badge: string }> = {
  VALID:         { label: 'Valid',          dot: 'bg-emerald-500', badge: 'bg-emerald-50  text-emerald-700' },
  EXPIRING_SOON: { label: 'Expiring Soon',  dot: 'bg-amber-400',   badge: 'bg-amber-50    text-amber-700'   },
  EXPIRED:       { label: 'Expired',        dot: 'bg-rose-400',    badge: 'bg-rose-50     text-rose-700'    },
  UNKNOWN:       { label: 'No Expiry',      dot: 'bg-slate-300',   badge: 'bg-slate-100   text-slate-500'   },
}

function ExpiryBadge({ expiryDate }: { expiryDate?: string }) {
  const status = getExpiryStatus(expiryDate)
  const { label, dot, badge } = EXPIRY_CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  )
}

// ─ Form badge ───────────────────────────────────────────────────────────────
const FORM_COLORS: Record<string, string> = {
  Tablet:    'bg-blue-50   text-blue-700',
  Capsule:   'bg-violet-50 text-violet-700',
  Syrup:     'bg-cyan-50   text-cyan-700',
  Injection: 'bg-rose-50   text-rose-700',
  Cream:     'bg-pink-50   text-pink-700',
  Drops:     'bg-teal-50   text-teal-700',
  Inhaler:   'bg-sky-50    text-sky-700',
  Patch:     'bg-orange-50 text-orange-700',
  Other:     'bg-slate-100 text-slate-600',
}

function FormBadge({ form }: { form?: string }) {
  if (!form) return <span className="text-[12px] text-slate-400">—</span>
  const cls = FORM_COLORS[form] ?? 'bg-slate-100 text-slate-600'
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}>
      {form}
    </span>
  )
}

// ─ Delete confirmation row ──────────────────────────────────────────────────
interface DeleteConfirmProps {
  onConfirm: () => void
  onCancel: () => void
  loading?: boolean
}

function DeleteConfirm({ onConfirm, onCancel, loading }: DeleteConfirmProps) {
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

// ─ Drugs tab ────────────────────────────────────────────────────────────────
interface DrugsTabProps {
  drugs: Drug[]
  loading: boolean
  error: string | null
  addDrug: ReturnType<typeof useDrugs>['addDrug']
  updateDrug: ReturnType<typeof useDrugs>['updateDrug']
  deleteDrug: ReturnType<typeof useDrugs>['deleteDrug']
  refetch: () => void
}

function DrugsTab({ drugs, loading, error, addDrug, updateDrug, deleteDrug, refetch }: DrugsTabProps) {
  const [search, setSearch]           = useState('')
  const [formOpen, setFormOpen]       = useState(false)
  const [editTarget, setEditTarget]   = useState<Drug | undefined>()
  const [deletingId, setDeletingId]   = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<number | null>(null)

  const forms = Array.from(new Set(drugs.map(d => d.form).filter(Boolean))) as string[]

  const filtered = drugs.filter(d => {
    const q = search.toLowerCase()
    return !q || d.drugName.toLowerCase().includes(q) || (d.strength ?? '').toLowerCase().includes(q)
  })

  function openEdit(drug: Drug) {
    setEditTarget(drug)
    setFormOpen(true)
  }

  function openCreate() {
    setEditTarget(undefined)
    setFormOpen(true)
  }

  async function handleDelete(drugId: number) {
    setDeletingId(drugId)
    await deleteDrug(drugId)
    setDeletingId(null)
    setPendingDelete(null)
  }

  return (
    <>
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard title="Total Drugs"    value={drugs.length}                                    icon={<FlaskConical className="h-5 w-5" />} variant="info"    loading={loading} />
        <StatCard title="Unique Forms"   value={new Set(drugs.map(d => d.form).filter(Boolean)).size} icon={<Layers className="h-5 w-5" />}       variant="default" loading={loading} />
        <StatCard title="No Form Listed" value={drugs.filter(d => !d.form).length}               icon={<AlertTriangle className="h-5 w-5" />} variant="warning" loading={loading} />
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          {/* Form filter pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mr-1">Form</span>
            {['All', ...forms].map(f => (
              <button
                key={f}
                type="button"
                onClick={() => setSearch(f === 'All' ? '' : f)}
                className={[
                  'rounded-full px-3 py-0.5 text-[11px] font-semibold transition',
                  search === (f === 'All' ? '' : f)
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200',
                ].join(' ')}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search drugs…"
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
              <PlusCircle className="h-3.5 w-3.5" /> New Drug
            </Button>
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[60px_1fr_120px_100px_120px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['ID', 'Name', 'Strength', 'Form', 'Actions'].map((h, i) => (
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
        {loading && !error && Array.from({ length: 5 }).map((_, i) => <DrugRowSkeleton key={i} />)}

        {/* Empty */}
        {!loading && !error && filtered.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            No drugs found{search ? ` for "${search}"` : ''}.
          </p>
        )}

        {/* Rows */}
        {!loading && !error && filtered.map(d => (
          <div
            key={d.drugId}
            className="grid grid-cols-[60px_1fr_120px_100px_120px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 hover:bg-slate-50 transition-colors"
          >
            <span className="font-mono text-[12px] font-semibold text-blue-600">
              #{String(d.drugId).padStart(4, '0')}
            </span>

            <span className="text-[13px] font-medium text-slate-800 truncate">{d.drugName}</span>

            <span className="text-[13px] text-slate-500">{d.strength ?? '—'}</span>

            <FormBadge form={d.form} />

            {/* Actions */}
            {pendingDelete === d.drugId ? (
              <DeleteConfirm
                onConfirm={() => handleDelete(d.drugId!)}
                onCancel={() => setPendingDelete(null)}
                loading={deletingId === d.drugId}
              />
            ) : (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-400 hover:text-blue-600"
                  onClick={() => openEdit(d)}
                  aria-label={`Edit ${d.drugName}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-400 hover:text-rose-500"
                  onClick={() => setPendingDelete(d.drugId!)}
                  aria-label={`Delete ${d.drugName}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <DrugFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        drug={editTarget}
        addDrug={addDrug}
        updateDrug={updateDrug}
      />
    </>
  )
}

// ─ Batches tab ──────────────────────────────────────────────────────────────
type ExpiryFilter = 'ALL' | ExpiryStatus

const EXPIRY_TABS: { key: ExpiryFilter; label: string }[] = [
  { key: 'ALL',           label: 'All' },
  { key: 'VALID',         label: 'Valid' },
  { key: 'EXPIRING_SOON', label: 'Expiring Soon' },
  { key: 'EXPIRED',       label: 'Expired' },
  { key: 'UNKNOWN',       label: 'No Expiry' },
]

interface BatchesTabProps {
  batches: DrugBatch[]
  drugs: Drug[]
  loadingBatches: boolean
  loadingDrugs: boolean
  errorBatches: string | null
  addBatch: ReturnType<typeof useDrugBatches>['addBatch']
  updateBatch: ReturnType<typeof useDrugBatches>['updateBatch']
  deleteBatch: ReturnType<typeof useDrugBatches>['deleteBatch']
  refetch: () => void
}

function BatchesTab({
  batches, drugs, loadingBatches, loadingDrugs, errorBatches,
  addBatch, updateBatch, deleteBatch, refetch,
}: BatchesTabProps) {
  const [search, setSearch]               = useState('')
  const [expiryFilter, setExpiryFilter]   = useState<ExpiryFilter>('ALL')
  const [drugFilter, setDrugFilter]       = useState<number | 'ALL'>('ALL')
  const [formOpen, setFormOpen]           = useState(false)
  const [editTarget, setEditTarget]       = useState<DrugBatch | undefined>()
  const [deletingNo, setDeletingNo]       = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)

  const loading = loadingBatches || loadingDrugs

  const expiring = batches.filter(b => getExpiryStatus(b.expiryDate) === 'EXPIRING_SOON').length
  const expired  = batches.filter(b => getExpiryStatus(b.expiryDate) === 'EXPIRED').length

  const filtered = batches.filter(b => {
    if (drugFilter !== 'ALL' && b.drugId !== drugFilter) return false
    if (expiryFilter !== 'ALL' && getExpiryStatus(b.expiryDate) !== expiryFilter) return false
    const q = search.toLowerCase()
    return !q || b.batchNo.toLowerCase().includes(q)
  })

  const drugMap = new Map(drugs.map(d => [d.drugId, d]))

  function openEdit(batch: DrugBatch) {
    setEditTarget(batch)
    setFormOpen(true)
  }

  function openCreate() {
    setEditTarget(undefined)
    setFormOpen(true)
  }

  async function handleDelete(batchNo: string) {
    setDeletingNo(batchNo)
    await deleteBatch(batchNo)
    setDeletingNo(null)
    setPendingDelete(null)
  }

  return (
    <>
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard title="Total Batches"  value={batches.length} icon={<Layers className="h-5 w-5" />}        variant="info"    loading={loading} />
        <StatCard title="Expiring Soon"  value={expiring}       icon={<AlertTriangle className="h-5 w-5" />} variant="warning" loading={loading} />
        <StatCard title="Expired"        value={expired}        icon={<CalendarX className="h-5 w-5" />}     variant="danger"  loading={loading} />
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          {/* Expiry tabs */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {EXPIRY_TABS.map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setExpiryFilter(tab.key)}
                className={[
                  'rounded-lg px-3 py-1 text-[12px] font-semibold transition-colors',
                  expiryFilter === tab.key
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Drug filter */}
            <select
              value={drugFilter}
              onChange={e => setDrugFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[12px] text-slate-700 outline-none focus:border-blue-500"
              aria-label="Filter by drug"
            >
              <option value="ALL">All Drugs</option>
              {drugs.map(d => (
                <option key={d.drugId} value={d.drugId}>{drugLabel(d)}</option>
              ))}
            </select>

            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search batch no…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-8 w-44 pl-8 text-[13px]"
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
            <Button size="sm" onClick={openCreate} className="h-8 gap-1.5 text-[12px]">
              <PlusCircle className="h-3.5 w-3.5" /> New Batch
            </Button>
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[140px_1fr_110px_120px_70px_120px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['Batch No', 'Drug', 'Manuf. Date', 'Expiry', 'Qty', 'Actions'].map((h, i) => (
            <span key={i} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {/* Error */}
        {errorBatches && (
          <div className="flex items-center gap-2 px-5 py-8 text-sm text-rose-500">
            <XCircle className="h-4 w-4 shrink-0" />{errorBatches}
          </div>
        )}

        {/* Skeletons */}
        {loading && !errorBatches && Array.from({ length: 5 }).map((_, i) => <BatchRowSkeleton key={i} />)}

        {/* Empty */}
        {!loading && !errorBatches && filtered.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            No batches found{search ? ` for "${search}"` : ''}.
          </p>
        )}

        {/* Rows */}
        {!loading && !errorBatches && filtered.map(b => {
          const drug = drugMap.get(b.drugId)
          return (
            <div
              key={`${b.batchNo}-${b.drugId}`}
              className="grid grid-cols-[140px_1fr_110px_120px_70px_120px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 hover:bg-slate-50 transition-colors"
            >
              <span className="font-mono text-[12px] font-semibold text-blue-600 truncate">{b.batchNo}</span>

              <span className="text-[13px] text-slate-700 truncate">
                {drug ? drugLabel(drug) : `Drug ${b.drugId}`}
              </span>

              <span className="text-[12px] text-slate-500">{formatDate(b.manufactureDate)}</span>

              <ExpiryBadge expiryDate={b.expiryDate} />

              <span className="text-[13px] text-slate-700">
                {b.initialQtyProduced != null ? b.initialQtyProduced.toLocaleString() : '—'}
              </span>

              {/* Actions */}
              {pendingDelete === b.batchNo ? (
                <DeleteConfirm
                  onConfirm={() => handleDelete(b.batchNo)}
                  onCancel={() => setPendingDelete(null)}
                  loading={deletingNo === b.batchNo}
                />
              ) : (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-slate-400 hover:text-blue-600"
                    onClick={() => openEdit(b)}
                    aria-label={`Edit batch ${b.batchNo}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-slate-400 hover:text-rose-500"
                    onClick={() => setPendingDelete(b.batchNo)}
                    aria-label={`Delete batch ${b.batchNo}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <DrugBatchFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        batch={editTarget}
        drugs={drugs}
        addBatch={addBatch}
        updateBatch={updateBatch}
        defaultDrugId={drugFilter !== 'ALL' ? drugFilter : undefined}
      />
    </>
  )
}

// ─ Page ─────────────────────────────────────────────────────────────────────
type TabKey = 'drugs' | 'batches'

export default function DrugRegistryPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('drugs')

  const { drugs, loading: drugsLoading, error: drugsError, addDrug, updateDrug, deleteDrug, refetch: refetchDrugs }
    = useDrugs()
  const { batches, loading: batchesLoading, error: batchesError, addBatch, updateBatch, deleteBatch, refetch: refetchBatches }
    = useDrugBatches()

  return (
    <div className="space-y-6">

      {/* Tab switcher */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('drugs')}
            className={[
              'flex items-center gap-2 rounded-lg px-4 py-1.5 text-[13px] font-semibold transition-colors',
              activeTab === 'drugs'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700',
            ].join(' ')}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Drugs
            {!drugsLoading && (
              <span className={`rounded-full px-1.5 text-[10px] ${activeTab === 'drugs' ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {drugs.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('batches')}
            className={[
              'flex items-center gap-2 rounded-lg px-4 py-1.5 text-[13px] font-semibold transition-colors',
              activeTab === 'batches'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700',
            ].join(' ')}
          >
            <Layers className="h-3.5 w-3.5" />
            Batches
            {!batchesLoading && (
              <span className={`rounded-full px-1.5 text-[10px] ${activeTab === 'batches' ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {batches.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'drugs' && (
        <DrugsTab
          drugs={drugs}
          loading={drugsLoading}
          error={drugsError}
          addDrug={addDrug}
          updateDrug={updateDrug}
          deleteDrug={deleteDrug}
          refetch={refetchDrugs}
        />
      )}

      {activeTab === 'batches' && (
        <BatchesTab
          batches={batches}
          drugs={drugs}
          loadingBatches={batchesLoading}
          loadingDrugs={drugsLoading}
          errorBatches={batchesError}
          addBatch={addBatch}
          updateBatch={updateBatch}
          deleteBatch={deleteBatch}
          refetch={refetchBatches}
        />
      )}
    </div>
  )
}
