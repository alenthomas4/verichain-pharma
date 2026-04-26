import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { clearStoredAuth } from '@/lib/auth'

export default function LogoutPage() {
  useEffect(() => {
    clearStoredAuth()
  }, [])

  return <Navigate to="/login" replace />
}
