import { useNavigate, useLocation } from 'react-router-dom'
import {
  Home,
  Package,
  Truck,
  FlaskConical,
  AlertTriangle,
  ClipboardList,
  Building2,
  Building,
  Users,
  ShieldAlert,
  ShoppingCart,
  Settings,
  LogOut,
  ChevronRight,
  SearchCheck,
} from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuBadge,
  SidebarSeparator,
} from '@/components/ui/sidebar'
import { getStoredAuth } from '@/lib/auth'

interface NavEntry {
  title: string
  icon: React.ElementType
  path: string
  badgeCount?: number
  badgeVariant?: 'warning' | 'danger'
  allowedRoles?: string[]
}

interface NavSection {
  label: string
  items: NavEntry[]
}

const sections: NavSection[] = [
  {
    label: 'Core',
    items: [
      { title: 'Dashboard', icon: Home, path: '/' },
      {
        title: 'Shipments',
        icon: Truck,
        path: '/shipments',
        badgeCount: 4,
        badgeVariant: 'warning',
        allowedRoles: ['PHARMACIST', 'WAREHOUSE_MGR', 'MANUFACTURER', 'ADMIN', 'AUDITOR'],
      },
      {
        title: 'Inventory',
        icon: Package,
        path: '/inventory',
        badgeCount: 2,
        badgeVariant: 'danger',
        allowedRoles: ['PHARMACIST', 'WAREHOUSE_MGR', 'MANUFACTURER', 'ADMIN'],
      },
    ],
  },
  {
    label: 'Compliance',
    items: [
      {
        title: 'Drug Registry',
        icon: FlaskConical,
        path: '/drug-registry',
        allowedRoles: ['PHARMACIST', 'MANUFACTURER', 'ADMIN', 'AUDITOR'],
      },
      {
        title: 'Discrepancies',
        icon: AlertTriangle,
        path: '/discrepancies',
        badgeCount: 1,
        badgeVariant: 'danger',
        allowedRoles: ['PHARMACIST', 'MANUFACTURER', 'ADMIN', 'AUDITOR'],
      },
      {
        title: 'Audit Log',
        icon: ClipboardList,
        path: '/audit-log',
        allowedRoles: ['ADMIN', 'AUDITOR'],
      },
    ],
  },
  {
    label: 'Auditor',
    items: [
      {
        title: 'Investigations',
        icon: SearchCheck,
        path: '/investigations',
        allowedRoles: ['AUDITOR', 'ADMIN'],
      },
    ],
  },
  {
    label: 'Admin',
    items: [
      { title: 'Facilities', icon: Building2, path: '/facilities', allowedRoles: ['ADMIN'] },
      { title: 'Companies', icon: Building, path: '/companies', allowedRoles: ['ADMIN'] },
      { title: 'Users & Roles', icon: Users, path: '/users', allowedRoles: ['ADMIN'] },
    ],
  },
]

const badgeCls: Record<NonNullable<NavEntry['badgeVariant']>, string> = {
  warning: 'bg-amber-100 text-amber-600',
  danger:  'bg-rose-100  text-rose-500',
}

export default function AppSidebar() {
  const navigate  = useNavigate()
  const { pathname } = useLocation()
  const auth = getStoredAuth()

  const rawRole = auth?.role || auth?.user?.roles?.[0] || null
  const currentRole = rawRole?.toUpperCase() ?? null
  const displayName = auth?.user?.fullName || auth?.user?.username || 'User'
  const roleText = currentRole || 'Account'
  const isPharmacist = roleText === 'PHARMACIST'

  function isAllowed(allowedRoles?: string[]): boolean {
    if (!allowedRoles || allowedRoles.length === 0) return true
    if (!currentRole) return false
    return allowedRoles.includes(currentRole)
  }

  const visibleSections = sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => isAllowed(item.allowedRoles)),
    }))
    .filter((section) => section.items.length > 0)

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U'

  return (
    <Sidebar collapsible="icon">
      {/* Logo / brand */}
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
              <path d="M12 3l7 4v10l-7 4-7-4V7l7-4z" />
              <path d="M8 12h8" />
              <path d="M12 8v8" />
            </svg>
          </div>
          <div className="group-data-[collapsible=icon]:hidden">
            <p className="text-[14px] font-bold leading-none text-sidebar-foreground">
              <span>Veri</span><span className="text-blue-600">chain</span>
            </p>
            <p className="mt-0.5 text-[11px] text-sidebar-foreground/50">Supply Chain OS</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="py-2">
        {visibleSections.map((section, idx) => (
          <div key={section.label}>
            {idx > 0 && <SidebarSeparator />}
            <SidebarGroup>
              <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
              <SidebarMenu>
                {section.items.map(item => {
                  const Icon = item.icon
                  const isActive = pathname === item.path
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={item.title}
                        onClick={() => navigate(item.path)}
                        className="cursor-pointer"
                      >
                        <Icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                      {item.badgeCount !== undefined && item.badgeCount > 0 && (
                        <SidebarMenuBadge
                          className={item.badgeVariant ? badgeCls[item.badgeVariant] : ''}
                        >
                          {item.badgeCount}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroup>
          </div>
        ))}

        {isPharmacist && (
          <>
            {/* Quick actions group */}
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Pharmacist Actions</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Record Sale" isActive={pathname === '/record-sale'} onClick={() => navigate('/record-sale')} className="cursor-pointer">
                    <ShoppingCart />
                    <span>Record Sale</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Flag Auditor" onClick={() => alert('Flag Auditor')} className="cursor-pointer text-rose-500 hover:text-rose-600">
                    <ShieldAlert />
                    <span>Flag Auditor</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      {/* User footer */}
      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Profile" onClick={() => navigate('/profile')} className="h-auto cursor-pointer py-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                {initials}
              </div>
              <div className="flex min-w-0 flex-1 flex-col group-data-[collapsible=icon]:hidden">
                <span className="truncate text-[12px] font-semibold leading-tight text-sidebar-foreground">{displayName}</span>
                <span className="truncate text-[11px] text-sidebar-foreground/50">{roleText}</span>
              </div>
              <ChevronRight className="ml-auto h-3.5 w-3.5 text-sidebar-foreground/40 group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Settings" onClick={() => navigate('/settings')} className="cursor-pointer">
              <Settings />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Log out" onClick={() => navigate('/logout')} className="cursor-pointer text-rose-500 hover:text-rose-600">
              <LogOut />
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
