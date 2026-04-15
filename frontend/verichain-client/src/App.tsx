import { Navigate, Route, Routes } from 'react-router-dom'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SidebarProvider } from '@/components/ui/sidebar'
import AppSidebar from './features/Sidebar'
import TopBar from './features/TopBar'
import LoginPage from './pages/LoginPage'
import ShipmentsPage from './pages/ShipmentsPage'
import PharmacistDashboard from './pages/PharmacistDashboard'
import DrugRegistryPage from './pages/DrugRegistryPage'
import InventoryPage from './pages/InventoryPage'
import FacilitiesPage from './pages/FacilitiesPage'

function PlaceholderPage({ name }: { name: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-sm">
      {name} page
    </div>
  )
}

function isAuthenticated() {
  return sessionStorage.getItem('vc_auth') !== null
}

function ProtectedLayout() {
  if (!isAuthenticated()) return <Navigate to="/login" replace />

  return (
    <TooltipProvider>
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-slate-100">
          <AppSidebar />
          <div className="flex flex-1 flex-col overflow-hidden">
            <TopBar />
            <main className="flex-1 overflow-auto p-6">
              <Routes>
                <Route path="/"              element={<PharmacistDashboard />} />
                <Route path="/shipments"     element={<ShipmentsPage />} />
                <Route path="/inventory"     element={<InventoryPage />} />
                <Route path="/drug-registry" element={<DrugRegistryPage />} />
                <Route path="/discrepancies" element={<PlaceholderPage name="Discrepancies" />} />
                <Route path="/audit-log"     element={<PlaceholderPage name="Audit Log" />} />
                <Route path="/facilities"    element={<FacilitiesPage />} />
                <Route path="/users"         element={<PlaceholderPage name="Users & Roles" />} />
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
      <Route path="/*"      element={<ProtectedLayout />} />
    </Routes>
  )
}

export default App
