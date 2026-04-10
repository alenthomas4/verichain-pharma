import type { ReactNode } from 'react'

export interface NavItemProps {
    title: string
    icon: ReactNode
    isActive?: boolean
    badgeCount?: number
    badgeVariant?: 'warning' | 'danger' | 'muted'
    onClick?: () => void
}

const badgeStyles: Record<NonNullable<NavItemProps['badgeVariant']>, string> = {
    warning: 'bg-amber-100 text-amber-600',
    danger: 'bg-rose-100 text-rose-500',
    muted: 'bg-slate-200 text-slate-600',
}

export default function NavItem({
    title,
    icon,
    isActive = false,
    badgeCount,
    badgeVariant = 'warning',
    onClick,
}: NavItemProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                'flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors',
                isActive
                    ? 'bg-indigo-100 text-blue-600'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700',
            ].join(' ')}
        >
            <span className="shrink-0 text-current">{icon}</span>

            <span className="text-[13px] font-medium leading-none tracking-tight">
                {title}
            </span>

            {badgeCount !== undefined && badgeCount > 0 && (
                <span
                    className={[
                        'ml-auto inline-flex min-w-7 items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold',
                        badgeStyles[badgeVariant],
                    ].join(' ')}
                >
                    {badgeCount}
                </span>
            )}
        </button>
    )
}