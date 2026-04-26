import { useState } from 'react'
import {
  Building,
  RefreshCw,
  Search,
  PlusCircle,
  Pencil,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useCompanies } from '../hooks/useCompanies'
import type { PharmaceuticalCompany } from '../types/company'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import CompanyFormDialog from '../components/CompanyFormDialog'

// Row skeleton
function RowSkeleton() {
  return (
    <div className="grid grid-cols-[60px_1fr_1fr_100px] items-center gap-4 border-b border-slate-100 px-5 py-4">
      <Skeleton className="h-4 w-10 rounded" />
      <Skeleton className="h-4 w-40 rounded" />
      <Skeleton className="h-4 w-52 rounded" />
      <Skeleton className="h-6 w-16 rounded-md" />
    </div>
  )
}

// Delete confirm
function DeleteConfirm({ onConfirm, onCancel, loading }: { onConfirm: () => void; onCancel: () => void; loading?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] text-slate-500">Delete?</span>
      <button
        type="button"
        onClick={onConfirm}
        disabled={loading}
        className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
      >
        Yes
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
      >
        No
      </button>
    </div>
  )
}

// Stat card
function StatCard({ value, loading }: { value: number; loading: boolean }) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
        <Building className="h-5 w-5" />
      </div>
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">Total Companies</p>
        {loading
          ? <Skeleton className="mt-1.5 h-7 w-12 rounded-md" />
          : <p className="mt-0.5 text-2xl font-bold text-slate-800">{value}</p>}
      </div>
    </div>
  )
}

// Page
export default function CompaniesPage() {
  const { companies, loading, error, addCompany, updateCompany, deleteCompany, refetch } = useCompanies()

  const [search, setSearch]               = useState('')
  const [formOpen, setFormOpen]           = useState(false)
  const [editTarget, setEditTarget]       = useState<PharmaceuticalCompany | undefined>()
  const [deletingId, setDeletingId]       = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<number | null>(null)

  const filtered = companies.filter(c => {
    const q = search.toLowerCase()
    return !q || c.companyName.toLowerCase().includes(q) || (c.headOfficeAddress ?? '').toLowerCase().includes(q)
  })

  function openEdit(company: PharmaceuticalCompany) {
    setEditTarget(company)
    setFormOpen(true)
  }

  function openCreate() {
    setEditTarget(undefined)
    setFormOpen(true)
  }

  async function handleDelete(companyId: number) {
    setDeletingId(companyId)
    await deleteCompany(companyId)
    setDeletingId(null)
    setPendingDelete(null)
  }

  return (
    <div className="space-y-6">

      {/* Stat card */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard value={companies.length} loading={loading} />
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search companies…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-8 w-52 pl-8 text-[13px]"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={refetch}
              className="h-8 gap-1.5 border-blue-200 text-[12px] text-blue-700 hover:border-blue-300 hover:bg-blue-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
            <Button
              size="sm"
              onClick={openCreate}
              className="h-8 gap-1.5 bg-blue-600 text-[12px] text-white hover:bg-blue-700"
            >
              <PlusCircle className="h-3.5 w-3.5" /> New Company
            </Button>
          </div>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[60px_1fr_1fr_100px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['ID', 'Name', 'Address', 'Actions'].map((h, i) => (
            <span key={i} className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{h}</span>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 px-5 py-8 text-sm text-rose-500">
            <XCircle className="h-4 w-4 shrink-0" />{error}
          </div>
        )}

        {/* Skeletons */}
        {loading && !error && Array.from({ length: 4 }).map((_, i) => <RowSkeleton key={i} />)}

        {/* Empty */}
        {!loading && !error && filtered.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            No companies found{search ? ` for "${search}"` : ''}.
          </p>
        )}

        {/* Rows */}
        {!loading && !error && filtered.map(c => (
          <div
            key={c.companyId}
            className="grid grid-cols-[60px_1fr_1fr_100px] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0 hover:bg-slate-50 transition-colors"
          >
            <span className="font-mono text-[12px] font-semibold text-blue-600">
              #{String(c.companyId).padStart(3, '0')}
            </span>

            <span className="text-[13px] font-medium text-slate-800 truncate">{c.companyName}</span>

            <span className="text-[13px] text-slate-500 truncate">{c.headOfficeAddress ?? '—'}</span>

            {pendingDelete === c.companyId ? (
              <DeleteConfirm
                onConfirm={() => handleDelete(c.companyId!)}
                onCancel={() => setPendingDelete(null)}
                loading={deletingId === c.companyId}
              />
            ) : (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-400 hover:text-blue-600"
                  onClick={() => openEdit(c)}
                  aria-label={`Edit ${c.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-400 hover:text-rose-500"
                  onClick={() => setPendingDelete(c.companyId!)}
                  aria-label={`Delete ${c.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <CompanyFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        company={editTarget}
        addCompany={addCompany}
        updateCompany={updateCompany}
      />
    </div>
  )
}
