import Sidebar from './features/Sidebar'
import LoginPage from './pages/LoginPage'
import { Navigate, Route, Routes } from 'react-router-dom'

function DashboardPage() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-sm">
      Dashboard page
    </div>
  )
}

function ProductsPage() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-sm">
      Products page
    </div>
  )
}

function isAuthenticated() {
  return sessionStorage.getItem('vc_auth') !== null
}

function ProtectedLayout() {
  if (!isAuthenticated()) return <Navigate to="/login" replace />
  return (
    <main className="min-h-screen flex bg-slate-100">
      <Sidebar />
      <section className="flex-1 p-6">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </section>
    </main>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/*" element={<ProtectedLayout />} />
    </Routes>
  )
}

export default App