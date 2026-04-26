import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  ArrowRight,
  Search,
} from 'lucide-react'
import { useDiscrepancyReports } from '../hooks/useDiscrepancyReports'
import { getStoredAuth } from '../lib/auth'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'

function formatDate(ts: string | null | undefined): string {
  if (!ts) return '—'
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const SEVERITY_CLS: Record<string, string> = {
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
  const cls = SEVERITY_CLS[level] ?? 'bg-slate-100 text-slate-600'
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{level}</span>
}

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_CLS[status] ?? 'bg-slate-100 text-slate-600'
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{status.replace('_', ' ')}</span>
}

function StatCard({ title, value, sub, icon, variant, loading }: {
  title: string; value: number; sub?: string; icon: React.ReactNode
  variant: 'default' | 'danger' | 'warning' | 'emerald'; loading: boolean
}) {
  const bg = {
    default: 'bg-slate-100  text-slate-500',
    danger:  'bg-rose-50    text-rose-500',
    warning: 'bg-amber-50   text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  }[variant]
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${bg}`}>{icon}</div>
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>
        {loading
          ? <Skeleton className="mt-1.5 h-7 w-12 rounded-md" />
          : <p className="mt-0.5 text-2xl font-bold text-slate-800">{value}</p>}
        {sub && <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>}
      </div>
    </div>
  )
}

function RowSkeleton() {
  return (
    <div className="grid grid-cols-[60px_1fr_100px_100px_110px_100px] items-center gap-4 border-b border-slate-100 px-5 py-4">
      {[10, 32, 20, 20, 20, 16].map((w, i) => <Skeleton key={i} className={`h-4 w-${w} rounded`} />)}
    </div>
  )
}

export default function AuditorDashboard() {
  const navigate = useNavigate()
  const auth = getStoredAuth()
  const displayName = auth?.user?.fullName || auth?.user?.username || 'Auditor'

  // Fetch all reports (no facilityId scope for auditor)
  const { reports, loading, error, refetch } = useDiscrepancyReports(null)

  const open        = reports.filter(r => r.status === 'OPEN')
  const underReview = reports.filter(r => r.status === 'UNDER_REVIEW')
  const resolved    = reports.filter(r => r.status === 'RESOLVED')
  const critical    = reports.filter(r => r.severityLevel === 'CRITICAL' && r.status !== 'RESOLVED')

  // Top 8 pending reports (open + under review), critical first then by reportId desc
  const pending = [...open, ...underReview].sort((a, b) => {
    if (a.severityLevel === 'CRITICAL' && b.severityLevel !== 'CRITICAL') return -1
    if (b.severityLevel === 'CRITICAL' && a.severityLevel !== 'CRITICAL') return 1
    return (b.reportId ?? 0) - (a.reportId ?? 0)
  }).slice(0, 8)

  return (
    <div className="space-y-6">

      {/* Welcome header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-[16px] font-bold text-slate-800">Auditor Dashboard</h2>
        <p className="mt-1 text-sm text-slate-500">
          Welcome back, <span className="font-medium text-slate-700">{displayName}</span>. Review open discrepancy reports and flag issues for resolution.
        </p>
        {critical.length > 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {critical.length} critical report{critical.length > 1 ? 's' : ''} require{critical.length === 1 ? 's' : ''} immediate attention.
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard title="Total Reports"  value={reports.length}      icon={<ClipboardList  className="h-5 w-5" />} variant="default" loading={loading} />
        <StatCard title="Open"           value={open.length}         icon={<AlertTriangle  className="h-5 w-5" />} variant="danger"  loading={loading} sub="Needs review" />
        <StatCard title="Under Review"   value={underReview.length}  icon={<Search         className="h-5 w-5" />} variant="warning" loading={loading} />
        <StatCard title="Resolved"       value={resolved.length}     icon={<CheckCircle2   className="h-5 w-5" />} variant="emerald" loading={loading} />
      </div>

      {/* Pending reports table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-[14px] font-bold text-slate-800">Pending Reports</h3>
            <p className="mt-0.5 text-[12px] text-slate-500">Open and under-review reports awaiting investigation.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refetch}
              className="h-8 gap-1.5 border-blue-200 text-[12px] text-blue-700 hover:border-blue-300 hover:bg-blue-50">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
            <Button size="sm" onClick={() => navigate('/investigations')}
              className="h-8 gap-1.5 bg-blue-600 text-[12px] text-white hover:bg-blue-700">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[60px_1fr_100px_100px_110px_100px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['ID', 'Type / Batch', 'Facility', 'Severity', 'Date', 'Status'].map((h, i) => (
            <span key={i} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {error && (
          <div className="px-5 py-8 text-sm text-rose-500">{error}</div>
        )}

        {loading && Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)}

        {!loading && !error && pending.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-400" />
            <p className="text-sm font-medium text-slate-600">All caught up — no pending reports.</p>
          </div>
        )}

        {!loading && !error && pending.map(r => (
          <div key={r.reportId}
            className="grid grid-cols-[60px_1fr_100px_100px_110px_100px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 transition-colors hover:bg-slate-50">
            <span className="font-mono text-[12px] font-semibold text-blue-600">#{String(r.reportId).padStart(3, '0')}</span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-slate-700">{r.discrepancyType.replace(/_/g, ' ')}</p>
              {r.batchNo && <p className="truncate font-mono text-[11px] text-slate-400">{r.batchNo}</p>}
            </div>
            <span className="text-[12px] text-slate-500">#{r.facilityId}</span>
            <SeverityBadge level={r.severityLevel} />
            <span className="text-[12px] text-slate-500">{formatDate(r.createdTimestamp)}</span>
            <StatusBadge status={r.status} />
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => navigate('/investigations')} className="gap-1.5">
          <Search className="h-4 w-4" /> Investigate Reports
        </Button>
        <Button variant="outline" onClick={() => navigate('/audit-log')} className="gap-1.5">
          <ClipboardList className="h-4 w-4" /> Audit Log
        </Button>
        <Button variant="outline" onClick={() => navigate('/drug-registry')} className="gap-1.5">
          Drug Registry
        </Button>
      </div>
    </div>
  )
}
