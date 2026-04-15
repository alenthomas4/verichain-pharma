import {
  Package,
  AlertTriangle,
  CalendarClock,
  Truck,
  ShieldAlert,
  ShoppingCart,
  ArrowRight,
  Clock,
  XCircle,
} from 'lucide-react'
import { useShipments } from '../hooks/useShipments'
import type { ShipmentStatus } from '../types/shipment'
import { Skeleton } from '@/components/ui/skeleton'

// ─ Summary card ────────────────────────────────────────────────────────────
interface SummaryCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ReactNode
  variant?: 'default' | 'warning' | 'danger'
}

function SummaryCard({ title, value, subtitle, icon, variant = 'default' }: SummaryCardProps) {
  const iconBg = {
    default: 'bg-blue-50 text-blue-600',
    warning: 'bg-amber-50 text-amber-600',
    danger:  'bg-rose-50  text-rose-500',
  }[variant]

  return (
    <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
        {icon}
      </div>
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>
        <p className="mt-0.5 text-2xl font-bold text-slate-800">{value}</p>
        {subtitle && <p className="mt-0.5 text-[12px] text-slate-500">{subtitle}</p>}
      </div>
    </div>
  )
}

// ─ Status badge ─────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<ShipmentStatus, { label: string; cls: string }> = {
  PENDING:    { label: 'Pending',    cls: 'bg-amber-50  text-amber-700'   },
  IN_TRANSIT: { label: 'In Transit', cls: 'bg-blue-50   text-blue-700'   },
  DELIVERED:  { label: 'Delivered',  cls: 'bg-emerald-50 text-emerald-700' },
  CANCELLED:  { label: 'Cancelled',  cls: 'bg-rose-50   text-rose-700'   },
}

function StatusBadge({ status }: { status: ShipmentStatus }) {
  const { label, cls } = STATUS_CONFIG[status] ?? { label: status, cls: 'bg-slate-100 text-slate-600' }
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}>
      {label}
    </span>
  )
}

// ─ Helpers ──────────────────────────────────────────────────────────────────
function formatDate(ts: string | null) {
  if (!ts) return '—'
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function shipmentId(id: number) {
  return `#SH-${String(id).padStart(5, '0')}`
}

// ─ Quick action ─────────────────────────────────────────────────────────────
interface QuickActionProps {
  label: string
  description: string
  icon: React.ReactNode
  variant?: 'primary' | 'warning' | 'default'
  onClick?: () => void
}

function QuickAction({ label, description, icon, variant = 'default', onClick }: QuickActionProps) {
  const styles = {
    primary: 'border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700',
    warning: 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600',
    default: 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700',
  }[variant]

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors ${styles}`}
    >
      <span className="shrink-0">{icon}</span>
      <div className="flex-1">
        <p className="text-[13px] font-semibold">{label}</p>
        <p className="text-[11px] opacity-70">{description}</p>
      </div>
      <ArrowRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-60" />
    </button>
  )
}

// ─ Mock transactions (no API yet) ───────────────────────────────────────────
const recentTransactions = [
  { id: 'TXN-8821', drug: 'Amoxicillin 500mg', qty: 30, patient: 'P-1042', time: '10:24 AM', amount: '$12.50' },
  { id: 'TXN-8820', drug: 'Metformin 850mg',   qty: 60, patient: 'P-0987', time: '9:51 AM',  amount: '$8.00'  },
  { id: 'TXN-8819', drug: 'Lisinopril 10mg',   qty: 30, patient: 'P-1105', time: '9:12 AM',  amount: '$5.75'  },
  { id: 'TXN-8818', drug: 'Atorvastatin 20mg', qty: 90, patient: 'P-0033', time: '8:45 AM',  amount: '$22.00' },
]

// ─ Page ─────────────────────────────────────────────────────────────────────
export default function PharmacistDashboard() {
  const { shipments, loading, error } = useShipments()

  const pending = shipments.filter(s => s.shipmentStatus !== 'DELIVERED' && s.shipmentStatus !== 'CANCELLED')

  return (
    <div className="space-y-6">

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Total Drugs in Stock"
          value="1,284"
          subtitle="across 6 categories"
          icon={<Package className="h-5 w-5" />}
        />
        <SummaryCard
          title="Low Stock Alerts"
          value={8}
          subtitle="below minimum threshold"
          icon={<AlertTriangle className="h-5 w-5" />}
          variant="warning"
        />
        <SummaryCard
          title="Batches Expiring Soon"
          value={3}
          subtitle="within 30 days"
          icon={<CalendarClock className="h-5 w-5" />}
          variant="danger"
        />
      </div>

      {/* Incoming shipments — live from API */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-[14px] font-bold text-slate-800">Incoming Shipments</h2>
          {!loading && !error && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600">
              {pending.length} active
            </span>
          )}
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[130px_1fr_110px_100px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['Shipment ID', 'From → To', 'Status', 'Date'].map(h => (
            <span key={h} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 px-5 py-6 text-sm text-rose-500">
            <XCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Skeletons */}
        {loading && !error && Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="grid grid-cols-[130px_1fr_110px_100px] gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-4 w-40 rounded" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-16 rounded" />
          </div>
        ))}

        {/* Rows */}
        {!loading && !error && shipments.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-slate-400">No shipments found.</p>
        )}

        {!loading && !error && shipments.map(s => {
          const from = s.senderName   ?? `Facility ${s.senderFacilityId}`
          const to   = s.receiverName ?? `Facility ${s.receiverFacilityId}`
          return (
            <div
              key={s.shipmentId}
              className="grid grid-cols-[130px_1fr_110px_100px] items-center gap-4 border-b border-slate-100 px-5 py-3 last:border-0 hover:bg-slate-50 transition-colors"
            >
              <span className="font-mono text-[12px] font-semibold text-blue-600">
                {shipmentId(s.shipmentId)}
              </span>
              <span className="min-w-0 truncate text-[13px] text-slate-700">
                <span className="font-medium">{from}</span>
                <span className="mx-1.5 text-slate-300">→</span>
                <span className="text-slate-500">{to}</span>
              </span>
              <StatusBadge status={s.shipmentStatus} />
              <span className="text-[12px] text-slate-400">{formatDate(s.shipTimestamp)}</span>
            </div>
          )
        })}
      </div>

      {/* Recent transactions (mock — no transactions API yet) */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-[14px] font-bold text-slate-800">Recent Sales / Transactions</h2>
          <span className="text-[12px] text-slate-400">Today</span>
        </div>

        <div className="grid grid-cols-[100px_1fr_80px_100px_80px_80px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['Txn ID', 'Drug', 'Qty', 'Patient', 'Time', 'Amount'].map(h => (
            <span key={h} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {recentTransactions.map(t => (
          <div
            key={t.id}
            className="grid grid-cols-[100px_1fr_80px_100px_80px_80px] gap-4 border-b border-slate-100 px-5 py-3 last:border-0 hover:bg-slate-50 transition-colors"
          >
            <span className="font-mono text-[12px] font-semibold text-slate-700">{t.id}</span>
            <span className="text-[13px] text-slate-700">{t.drug}</span>
            <span className="text-[13px] text-slate-500">{t.qty}</span>
            <span className="text-[12px] text-slate-400">{t.patient}</span>
            <span className="inline-flex items-center gap-1 text-[12px] text-slate-400">
              <Clock className="h-3 w-3" />
              {t.time}
            </span>
            <span className="text-[13px] font-semibold text-emerald-700">{t.amount}</span>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="mb-3 text-[14px] font-bold text-slate-800">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <QuickAction
            label="Receive Shipment"
            description="Sign off and update inventory"
            icon={<Truck className="h-5 w-5 text-blue-600" />}
            variant="primary"
            onClick={() => alert('Receive Shipment')}
          />
          <QuickAction
            label="Flag Auditor"
            description="Report a suspicious discrepancy"
            icon={<ShieldAlert className="h-5 w-5 text-rose-500" />}
            variant="warning"
            onClick={() => alert('Flag Auditor')}
          />
          <QuickAction
            label="Record Sale"
            description="Deduct inventory and log payment"
            icon={<ShoppingCart className="h-5 w-5 text-slate-600" />}
            onClick={() => alert('Record Sale')}
          />
        </div>
      </div>
    </div>
  )
}
