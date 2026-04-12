import type { Shipment, ShipmentStatus } from '../types/shipment'

interface ShipmentItemProps {
    shipment: Shipment
}

const statusStyles: Record<ShipmentStatus, { dot: string; text: string; bg: string }> = {
    PENDING:    { dot: 'bg-amber-400',  text: 'text-amber-700',  bg: 'bg-amber-50' },
    IN_TRANSIT: { dot: 'bg-blue-500',   text: 'text-blue-700',   bg: 'bg-blue-50' },
    DELIVERED:  { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
    CANCELLED:  { dot: 'bg-rose-400',   text: 'text-rose-700',   bg: 'bg-rose-50' },
}

const statusLabel: Record<ShipmentStatus, string> = {
    PENDING:    'Pending',
    IN_TRANSIT: 'In Transit',
    DELIVERED:  'Delivered',
    CANCELLED:  'Cancelled',
}

function formatDate(ts: string | null) {
    if (!ts) return '—'
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function TrackingDots({ status }: { status: ShipmentStatus }) {
    const steps: ShipmentStatus[] = ['PENDING', 'IN_TRANSIT', 'DELIVERED']
    const activeIndex = steps.indexOf(status === 'CANCELLED' ? 'PENDING' : status)
    return (
        <div className="flex items-center gap-1">
            {steps.map((step, i) => (
                <>
                    <div
                        key={step}
                        className={`h-2.5 w-2.5 rounded-full ${
                            i <= activeIndex && status !== 'CANCELLED'
                                ? 'bg-emerald-500'
                                : 'bg-slate-300'
                        }`}
                    />
                    {i < steps.length - 1 && (
                        <div className={`h-0.5 w-5 ${
                            i < activeIndex && status !== 'CANCELLED' ? 'bg-emerald-500' : 'bg-slate-300'
                        }`} />
                    )}
                </>
            ))}
        </div>
    )
}

export default function ShipmentItem({ shipment }: ShipmentItemProps) {
    const { dot, text, bg } = statusStyles[shipment.shipmentStatus]
    const from = shipment.senderName ?? `Facility ${shipment.senderFacilityId}`
    const to   = shipment.receiverName ?? `Facility ${shipment.receiverFacilityId}`

    return (
        <div className="grid grid-cols-[140px_1fr_100px_140px_80px] items-center gap-4 px-5 py-4 border-b border-slate-100 hover:bg-slate-50 transition-colors">
            {/* ID */}
            <span className="text-[13px] font-semibold text-blue-600">
                #SH-{String(shipment.shipmentId).padStart(5, '0')}
            </span>

            {/* Route */}
            <div className="text-[13px] text-slate-600 leading-snug">
                <span className="font-medium text-slate-800">{from}</span>
                <span className="mx-1 text-slate-400">→</span>
                <span>{to}</span>
            </div>

            {/* Status badge */}
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${bg} ${text}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                {statusLabel[shipment.shipmentStatus]}
            </span>

            {/* Tracking dots */}
            <TrackingDots status={shipment.shipmentStatus} />

            {/* Date */}
            <span className="text-[12px] text-slate-400 text-right">
                {formatDate(shipment.shipTimestamp)}
            </span>
        </div>
    )
}