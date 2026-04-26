import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  XCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { useDiscrepancyReports } from '../hooks/useDiscrepancyReports'
import { useFacilities } from '../hooks/useFacilities'
import { getStoredAuth } from '../lib/auth'
import type { DiscrepancyReport, SeverityLevel } from '../types/discrepancyReport'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

// ─── helpers ──────────────────────────────────────────────────────────────────

function formatDate(ts: string | null | undefined): string {
  if (!ts) return '—'
  return new Date(ts).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

// ─── badges ───────────────────────────────────────────────────────────────────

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
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${cls}`}>{level}</span>
}

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_CLS[status] ?? 'bg-slate-100 text-slate-600'
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${cls}`}>{status.replace('_', ' ')}</span>
}

// ─── expanded detail panel ────────────────────────────────────────────────────

function DetailPanel({ report, facilityName }: { report: DiscrepancyReport; facilityName: string }) {
  return (
    <div className="col-span-full border-t border-slate-100 bg-slate-50 px-5 py-4">
      <div className="grid gap-3 text-[13px] sm:grid-cols-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Report ID</p>
          <p className="mt-0.5 font-mono font-medium text-slate-700">#{r(report.reportId)}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Facility</p>
          <p className="mt-0.5 text-slate-700">{facilityName}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Filed</p>
          <p className="mt-0.5 text-slate-700">{formatDate(report.createdTimestamp)}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Drug ID</p>
          <p className="mt-0.5 text-slate-700">{report.drugId ? `#${report.drugId}` : '—'}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Batch No</p>
          <p className="mt-0.5 font-mono text-slate-700">{report.batchNo || '—'}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Shipment ID</p>
          <p className="mt-0.5 text-slate-700">{report.shipmentId ? `#${report.shipmentId}` : '—'}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Type</p>
          <p className="mt-0.5 text-slate-700">{report.discrepancyType.replace(/_/g, ' ')}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Severity</p>
          <SeverityBadge level={report.severityLevel} />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Status</p>
          <StatusBadge status={report.status} />
        </div>
      </div>
    </div>
  )
}

function r(id?: number) {
  return id != null ? String(id).padStart(3, '0') : '???'
}

// ─── row skeleton ─────────────────────────────────────────────────────────────

function RowSkeleton() {
  return (
    <div className="grid grid-cols-[44px_60px_1fr_120px_100px_100px_110px_1fr] items-center gap-4 border-b border-slate-100 px-5 py-4">
      {[6, 10, 28, 20, 20, 20, 20, 16].map((w, i) => <Skeleton key={i} className={`h-4 w-${w} rounded`} />)}
    </div>
  )
}

// ─── filter types ─────────────────────────────────────────────────────────────

type StatusFilter   = 'ALL' | 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED'
type SevFilter      = 'ALL' | SeverityLevel

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL',          label: 'All' },
  { key: 'OPEN',         label: 'Open' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'RESOLVED',     label: 'Resolved' },
]

const SEV_TABS: { key: SevFilter; label: string }[] = [
  { key: 'ALL',      label: 'All' },
  { key: 'CRITICAL', label: 'Critical' },
  { key: 'HIGH',     label: 'High' },
  { key: 'MEDIUM',   label: 'Medium' },
  { key: 'LOW',      label: 'Low' },
]

// ─── page ─────────────────────────────────────────────────────────────────────

export default function ReportInvestigationsPage() {
  const auth = getStoredAuth()
  const role = (auth?.role || auth?.user?.roles?.[0] || '').toUpperCase()
  const canResolve = role === 'ADMIN' || role === 'AUDITOR'

  // Auditors and admins see all reports
  const { reports, loading, error, resolveReport, refetch } = useDiscrepancyReports(null)
  const { facilities } = useFacilities()

  const facilityName = (id: number) => {
    const f = facilities.find(f => f.facilityId === id)
    return f ? f.name : `Facility #${id}`
  }

  const [search, setSearch]           = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [sevFilter, setSevFilter]     = useState<SevFilter>('ALL')
  const [expanded, setExpanded]       = useState<number | null>(null)
  const [resolvingId, setResolvingId] = useState<number | null>(null)

  const countByStatus = (s: string) => reports.filter(r => r.status === s).length
  const countBySev    = (s: string) => reports.filter(r => r.severityLevel === s && r.status !== 'RESOLVED').length

  const filtered = reports.filter(r => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false
    if (sevFilter !== 'ALL' && r.severityLevel !== sevFilter) return false
    const q = search.toLowerCase()
    return !q
      || String(r.reportId).includes(q)
      || r.discrepancyType.toLowerCase().includes(q)
      || (r.batchNo ?? '').toLowerCase().includes(q)
      || facilityName(r.facilityId).toLowerCase().includes(q)
  })

  async function handleResolve(reportId: number) {
    setResolvingId(reportId)
    await resolveReport(reportId)
    setResolvingId(null)
  }

  function toggleExpand(id: number) {
    setExpanded(prev => prev === id ? null : id)
  }

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-[16px] font-bold text-slate-800">Report Investigations</h2>
        <p className="mt-1 text-[13px] text-slate-500">
          Review all filed discrepancy reports across facilities. Expand a row for full details.
        </p>
      </div>

      {/* Summary chips */}
      <div className="flex flex-wrap gap-3">
        {[
          { label: 'Open',         count: countByStatus('OPEN'),         cls: 'border-rose-200   bg-rose-50   text-rose-700' },
          { label: 'Under Review', count: countByStatus('UNDER_REVIEW'), cls: 'border-amber-200  bg-amber-50  text-amber-700' },
          { label: 'Resolved',     count: countByStatus('RESOLVED'),     cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
          { label: 'Critical (open)', count: countBySev('CRITICAL'),    cls: 'border-rose-300   bg-rose-100  text-rose-800' },
        ].map(chip => (
          <div key={chip.label} className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-[13px] font-semibold ${chip.cls}`}>
            {chip.label}
            <span className="rounded-full bg-white/60 px-1.5 py-0.5 text-[11px] font-bold">{loading ? '…' : chip.count}</span>
          </div>
        ))}
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Toolbar */}
        <div className="space-y-3 border-b border-slate-200 px-5 py-4">
          {/* Status filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {STATUS_TABS.map(tab => (
                <button key={tab.key} type="button" onClick={() => setStatusFilter(tab.key)}
                  className={['rounded-lg px-3 py-1 text-[12px] font-semibold transition-colors',
                    statusFilter === tab.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'].join(' ')}>
                  {tab.label}
                  {tab.key !== 'ALL' && !loading && (
                    <span className="ml-1.5 text-[10px] opacity-60">{countByStatus(tab.key)}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Severity filter */}
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {SEV_TABS.map(tab => (
                <button key={tab.key} type="button" onClick={() => setSevFilter(tab.key)}
                  className={['rounded-lg px-3 py-1 text-[12px] font-semibold transition-colors',
                    sevFilter === tab.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'].join(' ')}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="ml-auto flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input placeholder="Search reports…" value={search} onChange={e => setSearch(e.target.value)}
                  className="h-8 w-52 pl-8 text-[13px]" />
              </div>
              <Button variant="outline" size="sm" onClick={refetch}
                className="h-8 gap-1.5 border-blue-200 text-[12px] text-blue-700 hover:border-blue-300 hover:bg-blue-50">
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </Button>
            </div>
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[44px_60px_1fr_120px_100px_100px_110px_1fr] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['', 'ID', 'Type', 'Facility', 'Drug', 'Severity', 'Filed', 'Status / Action'].map((h, i) => (
            <span key={i} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {error && (
          <div className="flex items-center gap-2 px-5 py-8 text-sm text-rose-500">
            <XCircle className="h-4 w-4 shrink-0" />{error}
          </div>
        )}

        {loading && Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />)}

        {!loading && !error && filtered.length === 0 && (
          <p className="px-5 py-12 text-center text-sm text-slate-400">No reports match the current filters.</p>
        )}

        {!loading && !error && filtered.map((rep: DiscrepancyReport) => {
          const isOpen = expanded === rep.reportId
          return (
            <div key={rep.reportId} className="border-b border-slate-100 last:border-0">
              {/* Main row */}
              <div
                className="grid grid-cols-[44px_60px_1fr_120px_100px_100px_110px_1fr] items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50 cursor-pointer"
                onClick={() => rep.reportId != null && toggleExpand(rep.reportId)}
              >
                {/* Expand toggle */}
                <button type="button" className="flex items-center justify-center text-slate-400 hover:text-slate-600">
                  {isOpen
                    ? <ChevronUp className="h-4 w-4" />
                    : <ChevronDown className="h-4 w-4" />}
                </button>

                <span className="font-mono text-[12px] font-semibold text-blue-600">#{r(rep.reportId)}</span>

                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-slate-700">{rep.discrepancyType.replace(/_/g, ' ')}</p>
                  {rep.batchNo && <p className="truncate font-mono text-[11px] text-slate-400">{rep.batchNo}</p>}
                </div>

                <span className="truncate text-[12px] text-slate-600">{facilityName(rep.facilityId)}</span>

                <span className="text-[12px] text-slate-500">{rep.drugId ? `#${rep.drugId}` : '—'}</span>

                <SeverityBadge level={rep.severityLevel} />

                <span className="text-[12px] text-slate-500">{formatDate(rep.createdTimestamp)}</span>

                <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                  <StatusBadge status={rep.status} />
                  {canResolve && rep.status !== 'RESOLVED' && rep.reportId != null && (
                    <button type="button"
                      disabled={resolvingId === rep.reportId}
                      onClick={() => handleResolve(rep.reportId!)}
                      className="flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60">
                      <CheckCircle2 className="h-3 w-3" />
                      {resolvingId === rep.reportId ? '…' : 'Resolve'}
                    </button>
                  )}
                </div>
              </div>

              {/* Expanded detail */}
              {isOpen && rep.reportId != null && (
                <DetailPanel report={rep} facilityName={facilityName(rep.facilityId)} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
