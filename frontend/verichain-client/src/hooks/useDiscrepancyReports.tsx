import { useState, useEffect } from 'react'
import type { DiscrepancyReport } from '../types/discrepancyReport'
import { authHeaders } from '../lib/auth'

export function useDiscrepancyReports(facilityId?: number | null) {
  const [reports, setReports] = useState<DiscrepancyReport[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchReports()
  }, [facilityId]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchReports = async () => {
    setLoading(true)
    setError(null)
    try {
      const url = facilityId != null
        ? `/api/discrepancy-reports/facility/${facilityId}`
        : '/api/discrepancy-reports'
      const res = await fetch(url, { headers: authHeaders() })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const data: unknown = await res.json()
      setReports(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports')
    } finally {
      setLoading(false)
    }
  }

  const createReport = async (
    report: Omit<DiscrepancyReport, 'reportId' | 'createdTimestamp'>,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/discrepancy-reports', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ ...report, status: 'OPEN' }),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const created: DiscrepancyReport = await res.json()
      setReports(prev => [created, ...prev])
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to file report' }
    }
  }

  const resolveReport = async (reportId: number): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/discrepancy-reports/${reportId}/resolve`, {
        method: 'PATCH',
        headers: authHeaders(),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setReports(prev =>
        prev.map(r => r.reportId === reportId ? { ...r, status: 'RESOLVED' } : r),
      )
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to resolve report' }
    }
  }

  const deleteReport = async (reportId: number): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/discrepancy-reports/${reportId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setReports(prev => prev.filter(r => r.reportId !== reportId))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete report' }
    }
  }

  return { reports, loading, error, createReport, resolveReport, deleteReport, refetch: fetchReports }
}
