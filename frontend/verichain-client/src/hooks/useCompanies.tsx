import { useState, useEffect } from 'react'
import type { PharmaceuticalCompany } from '../types/company'
import { authHeaders } from '../lib/auth'

export function useCompanies() {
  const [companies, setCompanies] = useState<PharmaceuticalCompany[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchCompanies()
  }, [])

  const fetchCompanies = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/companies', { headers: authHeaders() })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const data: unknown = await res.json()
      setCompanies(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load companies')
    } finally {
      setLoading(false)
    }
  }

  const addCompany = async (company: Omit<PharmaceuticalCompany, 'companyId'>): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(company),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const created: PharmaceuticalCompany = await res.json()
      setCompanies(prev => [...prev, created])
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to add company' }
    }
  }

  const updateCompany = async (companyId: number, company: Omit<PharmaceuticalCompany, 'companyId'>): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/companies/${companyId}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ ...company, companyId }),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const updated: PharmaceuticalCompany = await res.json()
      setCompanies(prev => prev.map(c => c.companyId === companyId ? updated : c))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to update company' }
    }
  }

  const deleteCompany = async (companyId: number): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/companies/${companyId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setCompanies(prev => prev.filter(c => c.companyId !== companyId))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete company' }
    }
  }

  return { companies, loading, error, addCompany, updateCompany, deleteCompany, refetch: fetchCompanies }
}
