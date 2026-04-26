import { useState } from 'react'
import {
  AlertTriangle,
  RefreshCw,
  Search,
  PlusCircle,
  CheckCircle2,
  Trash2,
  XCircle,
  FileWarning,
} from 'lucide-react'
import { useDiscrepancyReports } from '../hooks/useDiscrepancyReports'
import { useInventoryRecord } from '../hooks/useInventoryRecord'
import { getStoredAuth } from '../lib/auth'
import type { DiscrepancyReport, SeverityLevel, ReportStatus } from '../types/discrepancyReport'
import type { InventoryRecord } from '../types/inventoryRecord'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import DiscrepancyReportFormDialog from '../components/DiscrepancyReportFormDialog'

// ─── helpers ─────────────────────────────────────────────────────────────────

function getProfile() {
  const auth = getStoredAuth()
  return {
    facilityId: auth?.user?.facilityId as number | null | undefined,
    role:       (auth?.role || auth?.user?.roles?.[0] || '').toUpperCase() as string,
  }
}

function formatDate(ts: string | null | undefined): string {
  if (!ts) return '—'
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// ─── badges ──────────────────────────────────────────────────────────────────

const SEVERITY_CLS: Record<SeverityLevel, string> = {
  LOW:      'bg-slate-100  text-slate-600',
  MEDIUM:   'bg-amber-50   text-amber-700',
  HIGH:     'bg-orange-50  text-orange-700',
  CRITICAL: 'bg-rose-100   text-rose-700',
}

const STATUS_CLS: Record<string, string> = {
  OPEN:         'bg-rose-50    text-rose-700',
  UNDER_REVIEW: 'bg-amber-50   text-amber-700',
  RESOLVED:     'bg-emerald-50 text-emerald-700',
}

function SeverityBadge({ level }: { level: string }) {
  const cls = SEVERITY_CLS[level as SeverityLevel] ?? 'bg-slate-100 text-slate-600'
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${cls}`}>{level}</span>
}

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_CLS[status] ?? 'bg-slate-100 text-slate-600'
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${cls}`}>{status.replace('_', ' ')}</span>
}

// ─── stat card ────────────────────────────────────────────────────────────────

function StatCard({ title, value, icon, variant, loading }: {
  title: string; value: number; icon: React.ReactNode
  variant: 'default' | 'danger' | 'warning' | 'emerald'; loading: boolean
}) {
  const bg = { default: 'bg-slate-100 text-slate-500', danger: 'bg-rose-50 text-rose-500', warning: 'bg-amber-50 text-amber-600', emerald: 'bg-emerald-50 text-emerald-600' }[variant]
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${bg}`}>{icon}</div>
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>
        {loading ? <Skeleton className="mt-1.5 h-7 w-12 rounded-md" /> : <p className="mt-0.5 text-2xl font-bold text-slate-800">{value}</p>}
      </div>
    </div>
  )
}

// ─── delete confirm ───────────────────────────────────────────────────────────

function DeleteConfirm({ onConfirm, onCancel, loading }: { onConfirm: () => void; onCancel: () => void; loading?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] text-slate-500">Delete?</span>
      <button type="button" onClick={onConfirm} disabled={loading}
        className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60">Yes</button>
      <button type="button" onClick={onCancel}
        className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50">No</button>
    </div>
  )
}

// ─── inventory discrepancy row skeleton ───────────────────────────────────────

function InvRowSkeleton() {
  return (
    <div className="grid grid-cols-[1fr_80px_80px_80px_80px_110px] items-center gap-4 border-b border-slate-100 px-5 py-4">
      {[32, 16, 14, 14, 14, 20].map((w, i) => <Skeleton key={i} className={`h-4 w-${w} rounded`} />)}
    </div>
  )
}

// ─── report row skeleton ──────────────────────────────────────────────────────

function ReportRowSkeleton() {
  return (
    <div className="grid grid-cols-[60px_120px_100px_120px_100px_120px_1fr] items-center gap-4 border-b border-slate-100 px-5 py-4">
      {[10, 24, 20, 28, 16, 20, 16].map((w, i) => <Skeleton key={i} className={`h-4 w-${w} rounded`} />)}
    </div>
  )
}

// ─── pre-fill type ────────────────────────────────────────────────────────────

interface Prefill { drugId?: number; batchNo?: string }

// ─── status filter type ───────────────────────────────────────────────────────

type StatusFilter = 'ALL' | ReportStatus

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL',          label: 'All' },
  { key: 'OPEN',         label: 'Open' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'RESOLVED',     label: 'Resolved' },
]

// ─── page ─────────────────────────────────────────────────────────────────────

export default function DiscrepanciesPage() {
  const { role, facilityId } = getProfile()

  const canFile  = role === 'PHARMACIST' || role === 'MANUFACTURER'
  const canAdmin = role === 'ADMIN'

  // Filers scope to their facility; auditors/admins see all reports
  const reportScope = canFile ? facilityId : null

  const { reports, loading: loadingReports, error: reportsError, createReport, resolveReport, deleteReport, refetch: refetchReports } =
    useDiscrepancyReports(reportScope)

  const { records, loading: loadingInv, error: invError, refetch: refetchInv } = useInventoryRecord()

  // Inventory records where expected != actual
  const invDiscrepancies: InventoryRecord[] = records.filter(r => r.expectedQty !== r.actualQty)

  // Check if a report is already filed for a given drugId + batchNo (open or under review)
  function isReported(drugId: number, batchNo: string): boolean {
    return reports.some(
      r => r.drugId === drugId && r.batchNo === batchNo && r.status !== 'RESOLVED',
    )
  }

  const [search, setSearch]               = useState('')
  const [statusFilter, setStatusFilter]   = useState<StatusFilter>('ALL')
  const [formOpen, setFormOpen]           = useState(false)
  const [prefill, setPrefill]             = useState<Prefill | undefined>()
  const [resolvingId, setResolvingId]     = useState<number | null>(null)
  const [deletingId, setDeletingId]       = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<number | null>(null)

  function openFileDialog(pre?: Prefill) {
    setPrefill(pre)
    setFormOpen(true)
  }

  const countByStatus = (s: string) => reports.filter(r => r.status === s).length

  const filteredReports = reports.filter(r => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false
    const q = search.toLowerCase()
    return !q || String(r.reportId).includes(q) || r.discrepancyType.toLowerCase().includes(q) || r.severityLevel.toLowerCase().includes(q) || (r.batchNo ?? '').toLowerCase().includes(q)
  })

  async function handleResolve(reportId: number) {
    setResolvingId(reportId)
    await resolveReport(reportId)
    setResolvingId(null)
  }

  async function handleDelete(reportId: number) {
    setDeletingId(reportId)
    await deleteReport(reportId)
    setDeletingId(null)
    setPendingDelete(null)
  }

  const noFacility = canFile && facilityId == null
  const loading = loadingReports || loadingInv

  return (
    <div className="space-y-6">

      {noFacility && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Your account has no facility assigned. You cannot file a report until a facility is linked.
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard title="Inv. Discrepancies" value={invDiscrepancies.length}    icon={<FileWarning   className="h-5 w-5" />} variant="danger"  loading={loading} />
        <StatCard title="Open Reports"        value={countByStatus('OPEN')}      icon={<AlertTriangle className="h-5 w-5" />} variant="warning" loading={loading} />
        <StatCard title="Under Review"        value={countByStatus('UNDER_REVIEW')} icon={<AlertTriangle className="h-5 w-5" />} variant="default" loading={loading} />
        <StatCard title="Resolved"            value={countByStatus('RESOLVED')}  icon={<CheckCircle2  className="h-5 w-5" />} variant="emerald" loading={loading} />
      </div>

      {/* ── Inventory Discrepancies (filers only) ─────────────────────────── */}
      {canFile && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-[14px] font-bold text-slate-800">Inventory Discrepancies</h3>
              <p className="mt-0.5 text-[12px] text-slate-500">
                Records where actual quantity differs from expected. File a report for each issue.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={refetchInv}
              className="h-8 gap-1.5 border-blue-200 text-[12px] text-blue-700 hover:border-blue-300 hover:bg-blue-50">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </div>

          {/* Column headers */}
          <div className="grid grid-cols-[1fr_80px_80px_80px_80px_110px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
            {['Location / Batch', 'Drug ID', 'Expected', 'Actual', 'Delta', 'Action'].map((h, i) => (
              <span key={i} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
            ))}
          </div>

          {invError && (
            <div className="flex items-center gap-2 px-5 py-8 text-sm text-rose-500">
              <XCircle className="h-4 w-4 shrink-0" />{invError}
            </div>
          )}

          {loadingInv && !invError && Array.from({ length: 4 }).map((_, i) => <InvRowSkeleton key={i} />)}

          {!loadingInv && !invError && invDiscrepancies.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-slate-400">
              No inventory discrepancies found — all quantities match.
            </p>
          )}

          {!loadingInv && !invError && invDiscrepancies.map(r => {
            const delta = r.actualQty - r.expectedQty
            const alreadyFiled = isReported(r.drugId, r.batchNo)
            return (
              <div key={`${r.storageLocation}-${r.drugId}-${r.batchNo}`}
                className="grid grid-cols-[1fr_80px_80px_80px_80px_110px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 transition-colors hover:bg-slate-50">

                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-slate-800">{r.storageLocation}</p>
                  <p className="truncate font-mono text-[11px] text-slate-400">{r.batchNo}</p>
                </div>

                <span className="text-[13px] text-slate-600">#{r.drugId}</span>

                <span className="text-[13px] text-slate-600">{r.expectedQty}</span>

                <span className={`text-[13px] font-semibold ${r.actualQty < r.expectedQty ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {r.actualQty}
                </span>

                <span className={`text-[13px] font-semibold ${delta < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {delta > 0 ? `+${delta}` : delta}
                </span>

                {alreadyFiled ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                    <AlertTriangle className="h-3 w-3" /> Reported
                  </span>
                ) : noFacility ? (
                  <span className="text-[11px] text-slate-400">No facility</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => openFileDialog({ drugId: r.drugId, batchNo: r.batchNo })}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-rose-700"
                  >
                    <PlusCircle className="h-3 w-3" /> File Report
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* ── Filed Reports ─────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-[14px] font-bold text-slate-800">Filed Reports</h3>
            <p className="mt-0.5 text-[12px] text-slate-500">
              {canFile ? 'Reports you have submitted for auditor review.' : 'All discrepancy reports across facilities.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Status filter tabs */}
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {STATUS_TABS.map(tab => (
                <button key={tab.key} type="button" onClick={() => setStatusFilter(tab.key)}
                  className={['rounded-lg px-3 py-1 text-[12px] font-semibold transition-colors',
                    statusFilter === tab.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'].join(' ')}>
                  {tab.label}
                  {tab.key !== 'ALL' && !loadingReports && (
                    <span className="ml-1.5 text-[10px] opacity-60">{countByStatus(tab.key)}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 w-40 pl-8 text-[13px]" />
            </div>

            <Button variant="outline" size="sm" onClick={refetchReports}
              className="h-8 gap-1.5 border-blue-200 text-[12px] text-blue-700 hover:border-blue-300 hover:bg-blue-50">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>

            {/* Manual file button for filers (no pre-fill) */}
            {canFile && !noFacility && (
              <Button size="sm" onClick={() => openFileDialog()} className="h-8 gap-1.5 bg-rose-600 text-[12px] text-white hover:bg-rose-700">
                <PlusCircle className="h-3.5 w-3.5" /> File Report
              </Button>
            )}
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[60px_120px_100px_120px_100px_120px_1fr] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['ID', 'Type', 'Severity', 'Batch No', 'Shipment', 'Date', 'Status'].map((h, i) => (
            <span key={i} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {reportsError && (
          <div className="flex items-center gap-2 px-5 py-8 text-sm text-rose-500">
            <XCircle className="h-4 w-4 shrink-0" />{reportsError}
          </div>
        )}

        {loadingReports && !reportsError && Array.from({ length: 5 }).map((_, i) => <ReportRowSkeleton key={i} />)}

        {!loadingReports && !reportsError && filteredReports.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            {canFile ? 'No reports filed yet. Use "File Report" on an inventory discrepancy above.' : 'No discrepancy reports found.'}
          </p>
        )}

        {!loadingReports && !reportsError && filteredReports.map((r: DiscrepancyReport) => (
          <div key={r.reportId}
            className="grid grid-cols-[60px_120px_100px_120px_100px_120px_1fr] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 transition-colors hover:bg-slate-50">

            <span className="font-mono text-[12px] font-semibold text-blue-600">#{String(r.reportId).padStart(3, '0')}</span>

            <span className="truncate text-[12px] font-medium text-slate-700">{r.discrepancyType.replace(/_/g, ' ')}</span>

            <SeverityBadge level={r.severityLevel} />

            <span className="truncate font-mono text-[12px] text-slate-500">{r.batchNo || '—'}</span>

            <span className="text-[12px] text-slate-500">{r.shipmentId ? `#${r.shipmentId}` : '—'}</span>

            <span className="text-[12px] text-slate-500">{formatDate(r.createdTimestamp)}</span>

            <div className="flex items-center gap-2">
              <StatusBadge status={r.status} />

              {canAdmin && r.status !== 'RESOLVED' && r.reportId != null && (
                <button type="button" title="Mark resolved" disabled={resolvingId === r.reportId}
                  onClick={() => handleResolve(r.reportId!)}
                  className="flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60">
                  <CheckCircle2 className="h-3 w-3" />
                  {resolvingId === r.reportId ? '…' : 'Resolve'}
                </button>
              )}

              {canAdmin && r.reportId != null && (
                pendingDelete === r.reportId ? (
                  <DeleteConfirm onConfirm={() => handleDelete(r.reportId!)} onCancel={() => setPendingDelete(null)} loading={deletingId === r.reportId} />
                ) : (
                  <button type="button" title="Delete" onClick={() => setPendingDelete(r.reportId!)}
                    className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Dialog */}
      {canFile && facilityId != null && (
        <DiscrepancyReportFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          facilityId={facilityId}
          prefill={prefill}
          createReport={createReport}
        />
      )}
    </div>
  )
}
