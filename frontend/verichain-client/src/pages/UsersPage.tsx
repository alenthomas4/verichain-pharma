import { useState } from 'react'
import {
  Users,
  ShieldCheck,
  FlaskConical,
  Stethoscope,
  ClipboardList,
  Warehouse,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react'
import { useUsers } from '../hooks/useUsers'
import { useFacilities } from '../hooks/useFacilities'
import type { UserRole } from '../types/user'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const ROLE_CONFIG: Record<UserRole, { label: string; badge: string; dot: string; icon: React.ReactNode }> = {
  ADMIN:        { label: 'Admin',         badge: 'bg-rose-50    text-rose-700',    dot: 'bg-rose-500',    icon: <ShieldCheck className="h-3.5 w-3.5" /> },
  PHARMACIST:   { label: 'Pharmacist',    badge: 'bg-blue-50    text-blue-700',    dot: 'bg-blue-500',    icon: <Stethoscope className="h-3.5 w-3.5" /> },
  MANUFACTURER: { label: 'Manufacturer',  badge: 'bg-violet-50  text-violet-700',  dot: 'bg-violet-500',  icon: <FlaskConical className="h-3.5 w-3.5" /> },
  AUDITOR:      { label: 'Auditor',       badge: 'bg-amber-50   text-amber-700',   dot: 'bg-amber-500',   icon: <ClipboardList className="h-3.5 w-3.5" /> },
  WAREHOUSE_MGR:{ label: 'Warehouse Mgr', badge: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500', icon: <Warehouse className="h-3.5 w-3.5" /> },
}

function RoleBadge({ role }: { role: UserRole }) {
  const cfg = ROLE_CONFIG[role] ?? { label: role, badge: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', icon: null }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${cfg.badge}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  const upper = status?.toUpperCase()
  const cls = upper === 'ACTIVE'
    ? 'bg-emerald-50 text-emerald-700'
    : upper === 'INACTIVE'
    ? 'bg-slate-100 text-slate-500'
    : 'bg-amber-50 text-amber-700'
  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${cls}`}>
      {status ?? '—'}
    </span>
  )
}

interface StatCardProps {
  title: string
  value: number
  icon: React.ReactNode
  variant: 'default' | 'info' | 'warning' | 'danger' | 'purple' | 'emerald'
  loading: boolean
}

function StatCard({ title, value, icon, variant, loading }: StatCardProps) {
  const iconBg: Record<StatCardProps['variant'], string> = {
    default: 'bg-slate-100  text-slate-500',
    info:    'bg-blue-50    text-blue-600',
    warning: 'bg-amber-50   text-amber-600',
    danger:  'bg-rose-50    text-rose-500',
    purple:  'bg-violet-50  text-violet-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  }
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg[variant]}`}>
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

function RowSkeleton() {
  return (
    <div className="grid grid-cols-[60px_1fr_1fr_160px_160px_120px] items-center gap-4 border-b border-slate-100 px-5 py-4">
      <Skeleton className="h-4 w-10 rounded" />
      <Skeleton className="h-4 w-36 rounded" />
      <Skeleton className="h-4 w-48 rounded" />
      <Skeleton className="h-5 w-28 rounded-full" />
      <Skeleton className="h-4 w-32 rounded" />
      <Skeleton className="h-5 w-20 rounded-full" />
    </div>
  )
}

type RoleFilter = 'ALL' | UserRole

const FILTER_TABS: { key: RoleFilter; label: string }[] = [
  { key: 'ALL',         label: 'All' },
  { key: 'ADMIN',       label: 'Admins' },
  { key: 'PHARMACIST',  label: 'Pharmacists' },
  { key: 'MANUFACTURER',label: 'Manufacturers' },
  { key: 'AUDITOR',     label: 'Auditors' },
  { key: 'WAREHOUSE_MGR', label: 'Warehouse' },
]

export default function UsersPage() {
  const { users, loading, error, refetch } = useUsers()
  const { facilities } = useFacilities()

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL')

  const facilityName = (id: number | null) => {
    if (id == null) return '—'
    const f = facilities.find(f => f.facilityId === id)
    return f ? f.name : `#${id}`
  }

  const countByRole = (role: UserRole) =>
    users.filter(u => (u.roles ?? []).includes(role)).length

  const filtered = users.filter(u => {
    if (roleFilter !== 'ALL' && !(u.roles ?? []).includes(roleFilter as UserRole)) return false
    const q = search.toLowerCase()
    return !q
      || u.username.toLowerCase().includes(q)
      || u.fullName.toLowerCase().includes(q)
      || u.email.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-6">

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard title="Total"        value={users.length}                loading={loading} variant="default" icon={<Users className="h-5 w-5" />} />
        <StatCard title="Admins"       value={countByRole('ADMIN')}        loading={loading} variant="danger"  icon={<ShieldCheck className="h-5 w-5" />} />
        <StatCard title="Pharmacists"  value={countByRole('PHARMACIST')}   loading={loading} variant="info"    icon={<Stethoscope className="h-5 w-5" />} />
        <StatCard title="Manufacturers"value={countByRole('MANUFACTURER')} loading={loading} variant="purple"  icon={<FlaskConical className="h-5 w-5" />} />
        <StatCard title="Auditors"     value={countByRole('AUDITOR')}      loading={loading} variant="warning" icon={<ClipboardList className="h-5 w-5" />} />
        <StatCard title="Warehouse"    value={countByRole('WAREHOUSE_MGR')}loading={loading} variant="emerald" icon={<Warehouse className="h-5 w-5" />} />
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          {/* Role filter tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
            {FILTER_TABS.map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRoleFilter(tab.key)}
                className={[
                  'rounded-lg px-3 py-1 text-[12px] font-semibold transition-colors',
                  roleFilter === tab.key
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700',
                ].join(' ')}
              >
                {tab.label}
                {tab.key !== 'ALL' && !loading && (
                  <span className="ml-1.5 text-[10px] opacity-60">
                    {countByRole(tab.key as UserRole)}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search users…"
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
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[60px_1fr_1fr_160px_160px_120px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['ID', 'Name', 'Email', 'Role(s)', 'Facility', 'Status'].map((h, i) => (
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
        {loading && !error && Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />)}

        {/* Empty */}
        {!loading && !error && filtered.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            No users found{search ? ` for "${search}"` : ''}.
          </p>
        )}

        {/* Rows */}
        {!loading && !error && filtered.map(u => (
          <div
            key={u.userId}
            className="grid grid-cols-[60px_1fr_1fr_160px_160px_120px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 transition-colors hover:bg-slate-50"
          >
            <span className="font-mono text-[12px] font-semibold text-blue-600">
              #{String(u.userId).padStart(3, '0')}
            </span>

            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-slate-800">{u.fullName || u.username}</p>
              {u.fullName && (
                <p className="truncate text-[11px] text-slate-400">@{u.username}</p>
              )}
            </div>

            <span className="truncate text-[13px] text-slate-500">{u.email}</span>

            <div className="flex flex-wrap gap-1">
              {(u.roles ?? []).length > 0
                ? (u.roles ?? []).map(r => <RoleBadge key={r} role={r} />)
                : <span className="text-[12px] text-slate-400">—</span>
              }
            </div>

            <span className="truncate text-[13px] text-slate-500">{facilityName(u.facilityId)}</span>

            <StatusBadge status={u.accountStatus} />
          </div>
        ))}
      </div>
    </div>
  )
}
