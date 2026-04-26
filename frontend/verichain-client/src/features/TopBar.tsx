import { useLocation } from 'react-router-dom'
import { SidebarTrigger } from '@/components/ui/sidebar'

const pageTitles: Record<string, string> = {
  '/':              'Dashboard',
  '/shipments':     'Shipments',
  '/inventory':     'Inventory',
  '/drug-registry': 'Drug Registry',
  '/discrepancies': 'Discrepancies',
  '/audit-log':     'Audit Log',
  '/facilities':    'Facilities',
  '/users':         'Users & Roles',
  '/profile':       'Profile',
  '/settings':      'Settings',
}

export default function TopBar() {
  const { pathname } = useLocation()
  const title = pageTitles[pathname] ?? 'Dashboard'

  return (
    <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
      <SidebarTrigger className="text-slate-500 hover:text-slate-700" />
      <h1 className="text-[17px] font-bold text-slate-800">{title}</h1>
    </header>
  )
}
