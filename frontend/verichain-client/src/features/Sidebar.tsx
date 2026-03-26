import NavItem from '../components/NavItem'

interface SidebarEntry {
    title: string
    icon: string
    isActive?: boolean
    badgeCount?: number
    badgeVariant?: 'warning' | 'danger' | 'muted'
}

interface SidebarSection {
    label: string
    items: SidebarEntry[]
}

const sections: SidebarSection[] = [
    {
        label: 'Core',
        items: [
            { title: 'Dashboard', icon: 'd', isActive: true },
            { title: 'Shipments', icon: 'd', badgeCount: 4, badgeVariant: 'warning' },
            { title: 'Inventory', icon: 'd', badgeCount: 2, badgeVariant: 'danger' },
        ],
    },
    {
        label: 'Compliance',
        items: [
            { title: 'Drug Registry', icon: 'd' },
            { title: 'Discrepancies', icon: 'd', badgeCount: 1, badgeVariant: 'danger' },
            { title: 'Audit Log', icon: 'd' },
        ],
    },
    {
        label: 'Admin',
        items: [
            { title: 'Facilities', icon: 'd' },
            { title: 'Users & Roles', icon: 'd' },
        ],
    },
]

export default function Sidebar() {
    return (
        <aside className="flex h-screen w-[360px] flex-col border-r border-slate-200 bg-white">
            <div className="flex items-center gap-4 border-b border-slate-200 px-7 py-7">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6" aria-hidden="true">
                        <path d="M12 3l7 4v10l-7 4-7-4V7l7-4z" />
                        <path d="M8 12h8" />
                        <path d="M12 8v8" />
                    </svg>
                </div>

                <div>
                    <p className="text-[40px] font-bold leading-none text-slate-800">Verichain</p>
                    <p className="mt-1 text-[15px] text-slate-500">Supply Chain OS</p>
                </div>
            </div>

            <div className="flex-1 space-y-8 overflow-y-auto px-5 py-6">
                {sections.map((section) => (
                    <section key={section.label}>
                        <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                            {section.label}
                        </p>
                        <div className="space-y-1.5">
                            {section.items.map((item) => (
                                <NavItem key={item.title} {...item} />
                            ))}
                        </div>
                    </section>
                ))}
            </div>

            <div className="flex items-center gap-3 border-t border-slate-200 px-7 py-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-lg font-semibold text-white">
                    AT
                </div>

                <div>
                    <p className="text-[17px] font-semibold leading-tight text-slate-800">Alen Thomas</p>
                    <p className="text-[15px] text-slate-500">Warehouse Manager</p>
                </div>

                <span className="ml-auto h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-emerald-100" aria-hidden="true" />
            </div>
        </aside>
    )
}