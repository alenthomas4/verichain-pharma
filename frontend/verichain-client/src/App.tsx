import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SidebarProvider } from '@/components/ui/sidebar'
import AppSidebar from './features/Sidebar'
import TopBar from './features/TopBar'
import LoginPage from './pages/LoginPage'
import LogoutPage from './pages/LogoutPage'
import ProfilePage from './pages/ProfilePage'
import ShipmentsPage from './pages/ShipmentsPage'
import PharmacistDashboard from './pages/PharmacistDashboard.tsx'
import WarehouseDashboard from './pages/WarehouseDashboard'
import DrugRegistryPage from './pages/DrugRegistryPage'
import InventoryPage from './pages/InventoryPage'
import FacilitiesPage from './pages/FacilitiesPage'
import CompaniesPage from './pages/CompaniesPage'
import RecordSalePage from './pages/RecordSalePage'
import UsersPage from './pages/UsersPage'
import DiscrepanciesPage from './pages/DiscrepanciesPage'
import AuditorDashboard from './pages/AuditorDashboard'
import ReportInvestigationsPage from './pages/ReportInvestigationsPage'
import { authHeaders, getStoredAuth, handleUnauthorized } from './lib/auth'

function PlaceholderPage({ name }: { name: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-sm">
      {name} page
    </div>
  )
}

function isAuthenticated() {
  return getStoredAuth()?.accessToken != null
}

function getCurrentRole(): string | null {
  const auth = getStoredAuth()
  if (!auth) return null
  const raw = auth.role || auth.user?.roles?.[0] || null
  return raw ? raw.toUpperCase() : null
}

function RoleHomePage() {
  const role = getCurrentRole()

  if (role === 'PHARMACIST') {
    return <PharmacistDashboard />
  }

  if (role === 'WAREHOUSE_MGR' || role === 'MANUFACTURER') {
    return <WarehouseDashboard />
  }

  if (role === 'AUDITOR') {
    return <AuditorDashboard />
  }

  return <ShipmentsPage />
}

function ProtectedLayout() {
  const accessToken = getStoredAuth()?.accessToken
  const [validating, setValidating] = useState(true)
  const [sessionValid, setSessionValid] = useState(false)

  useEffect(() => {
    if (!accessToken) {
      setSessionValid(false)
      setValidating(false)
      return
    }

    let cancelled = false
    async function verifySession() {
      try {
        const res = await fetch('/api/auth/me', { headers: authHeaders() })
        if (cancelled) return

        if (res.status === 401) {
          handleUnauthorized()
          setSessionValid(false)
          return
        }

        // For transient server errors, keep user in app and let page-level error handling run.
        setSessionValid(true)
      } catch {
        if (!cancelled) setSessionValid(true)
      } finally {
        if (!cancelled) setValidating(false)
      }
    }

    verifySession()
    return () => {
      cancelled = true
    }
  }, [accessToken])

  if (!isAuthenticated()) return <Navigate to="/login" replace />
  if (validating) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Validating session...</div>
  }
  if (!sessionValid) return <Navigate to="/login" replace />

  return (
    <TooltipProvider>
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-slate-100">
          <AppSidebar />
          <div className="flex flex-1 flex-col overflow-hidden">
            <TopBar />
            <main className="flex-1 overflow-auto p-6">
              <Routes>
                <Route path="/"              element={<RoleHomePage />} />
                <Route path="/shipments"     element={<ShipmentsPage />} />
                <Route path="/inventory"     element={<InventoryPage />} />
                <Route path="/drug-registry" element={<DrugRegistryPage />} />
                <Route path="/discrepancies" element={<DiscrepanciesPage />} />
                <Route path="/investigations" element={<ReportInvestigationsPage />} />
                <Route path="/audit-log"     element={<PlaceholderPage name="Audit Log" />} />
                <Route path="/facilities"    element={<FacilitiesPage />} />
                <Route path="/companies"    element={<CompaniesPage />} />
                <Route path="/record-sale" element={<RecordSalePage />} />
                <Route path="/users"         element={<UsersPage />} />
                <Route path="/profile"       element={<ProfilePage />} />
                <Route path="/settings"      element={<PlaceholderPage name="Settings" />} />
                <Route path="*"              element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/login"  element={<LoginPage />} />
      <Route path="/logout" element={<LogoutPage />} />
      <Route path="/*"      element={<ProtectedLayout />} />
    </Routes>
  )
}

export default App
