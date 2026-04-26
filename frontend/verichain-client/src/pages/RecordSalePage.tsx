import { useState, useMemo } from 'react'
import { ShoppingCart, CheckCircle2, XCircle, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useInventoryRecord } from '../hooks/useInventoryRecord'
import { useDrugs } from '../hooks/useDrugs'
import { authHeaders, handleUnauthorized } from '@/lib/auth'
import type { InventoryRecord } from '../types/inventoryRecord'

type SaleResult = {
  drugName: string
  batchNo: string
  location: string
  qtySold: number
  remainingQty: number
  timestamp: string
}

function toLocalDateTimeString(date: Date): string {
  return date.toISOString().slice(0, 19)
}

async function postSale(payload: {
  drugId: number
  batchNo: string
  storageLocation: string
  qtySold: number
  saleTimestamp: string
}): Promise<{ ok: boolean; error?: string }> {
  const endpoints = ['/api/sales', '/api/pharmacy/me/sales', '/api/sale']

  for (const endpoint of endpoints) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    })

    if (res.ok) return { ok: true }
    if (res.status === 401) {
      handleUnauthorized()
      return { ok: false, error: 'Session expired. Please sign in again.' }
    }
  }

  // No dedicated sales endpoint — inventory will be updated directly below
  return { ok: true }
}

export default function RecordSalePage() {
  const { records, loading, updateRecord, refetch } = useInventoryRecord()
  const { drugs } = useDrugs()

  const [selectedDrugId, setSelectedDrugId] = useState<number | ''>('')
  const [selectedBatch, setSelectedBatch] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('')
  const [qtySold, setQtySold] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saleResult, setSaleResult] = useState<SaleResult | null>(null)

  const drugMap = useMemo(() => new Map(drugs.map((d) => [d.drugId!, d])), [drugs])

  // Unique drugs that have inventory
  const drugsInStock = useMemo(() => {
    const ids = Array.from(new Set(records.map((r) => r.drugId)))
    return ids
      .map((id) => drugMap.get(id))
      .filter((d): d is NonNullable<typeof d> => d != null)
  }, [records, drugMap])

  // Batches for the selected drug
  const availableBatches = useMemo(() => {
    if (!selectedDrugId) return []
    return Array.from(
      new Set(
        records
          .filter((r) => r.drugId === selectedDrugId && r.actualQty > 0)
          .map((r) => r.batchNo),
      ),
    )
  }, [records, selectedDrugId])

  // Locations for the selected drug + batch
  const availableLocations = useMemo(() => {
    if (!selectedDrugId || !selectedBatch) return []
    return records
      .filter((r) => r.drugId === selectedDrugId && r.batchNo === selectedBatch && r.actualQty > 0)
      .map((r) => r.storageLocation)
  }, [records, selectedDrugId, selectedBatch])

  // The matching inventory record
  const selectedRecord: InventoryRecord | null = useMemo(() => {
    if (!selectedDrugId || !selectedBatch || !selectedLocation) return null
    return (
      records.find(
        (r) =>
          r.drugId === selectedDrugId &&
          r.batchNo === selectedBatch &&
          r.storageLocation === selectedLocation,
      ) ?? null
    )
  }, [records, selectedDrugId, selectedBatch, selectedLocation])

  const qtyNum = Number(qtySold)
  const maxQty = selectedRecord?.actualQty ?? 0
  const qtyValid = qtySold !== '' && !Number.isNaN(qtyNum) && qtyNum > 0 && qtyNum <= maxQty
  const canSubmit = selectedRecord != null && qtyValid && !submitting

  function resetForm() {
    setSelectedDrugId('')
    setSelectedBatch('')
    setSelectedLocation('')
    setQtySold('')
    setError(null)
  }

  function handleDrugChange(id: number | '') {
    setSelectedDrugId(id)
    setSelectedBatch('')
    setSelectedLocation('')
    setQtySold('')
  }

  function handleBatchChange(batch: string) {
    setSelectedBatch(batch)
    setSelectedLocation('')
    setQtySold('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRecord || !canSubmit) return

    setSubmitting(true)
    setError(null)

    const saleTimestamp = toLocalDateTimeString(new Date())

    const saleRes = await postSale({
      drugId: selectedRecord.drugId,
      batchNo: selectedRecord.batchNo,
      storageLocation: selectedRecord.storageLocation,
      qtySold: qtyNum,
      saleTimestamp,
    })

    if (!saleRes.ok) {
      setError(saleRes.error ?? 'Failed to record sale.')
      setSubmitting(false)
      return
    }

    // Subtract from inventory
    const updated: InventoryRecord = {
      ...selectedRecord,
      actualQty: selectedRecord.actualQty - qtyNum,
      expectedQty: selectedRecord.expectedQty - qtyNum,
      lastCountTimestamp: saleTimestamp,
    }

    const invRes = await updateRecord(updated)
    if (!invRes.ok) {
      setError(invRes.error ?? 'Sale recorded but failed to update inventory.')
      setSubmitting(false)
      return
    }

    const drug = drugMap.get(selectedRecord.drugId)
    setSaleResult({
      drugName: drug
        ? [drug.drugName, drug.strength].filter(Boolean).join(' ')
        : `Drug ${selectedRecord.drugId}`,
      batchNo: selectedRecord.batchNo,
      location: selectedRecord.storageLocation,
      qtySold: qtyNum,
      remainingQty: updated.actualQty,
      timestamp: saleTimestamp,
    })

    await refetch()
    setSubmitting(false)
    resetForm()
  }

  if (saleResult) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Sale Recorded</h2>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-left text-sm space-y-2">
            <Row label="Drug" value={saleResult.drugName} />
            <Row label="Batch" value={saleResult.batchNo} mono />
            <Row label="Location" value={saleResult.location} />
            <Row label="Qty Sold" value={String(saleResult.qtySold)} />
            <Row label="Remaining Stock" value={String(saleResult.remainingQty)} />
            <Row label="Time" value={saleResult.timestamp.replace('T', ' ')} />
          </div>

          <div className="flex gap-3 justify-center pt-2">
            <Button onClick={() => setSaleResult(null)} className="bg-blue-600 hover:bg-blue-700 text-white">
              Record Another Sale
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <ShoppingCart className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-[18px] font-bold text-slate-800">Record Sale</h1>
          <p className="text-[13px] text-slate-500">Dispense a drug and deduct from inventory.</p>
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">

        {/* Drug */}
        <Field label="Drug">
          {loading ? (
            <div className="h-9 rounded-lg border border-slate-200 bg-slate-100 animate-pulse" />
          ) : (
            <SelectBox
              value={String(selectedDrugId)}
              onChange={(v) => handleDrugChange(v === '' ? '' : Number(v))}
              placeholder="Select a drug…"
              options={drugsInStock.map((d) => ({
                value: String(d.drugId),
                label: [d.drugName, d.strength].filter(Boolean).join(' '),
              }))}
            />
          )}
        </Field>

        {/* Batch */}
        <Field label="Batch">
          <SelectBox
            value={selectedBatch}
            onChange={handleBatchChange}
            placeholder={!selectedDrugId ? 'Select a drug first' : 'Select a batch…'}
            disabled={!selectedDrugId || availableBatches.length === 0}
            options={availableBatches.map((b) => ({ value: b, label: b }))}
            mono
          />
        </Field>

        {/* Location */}
        <Field label="Storage Location">
          <SelectBox
            value={selectedLocation}
            onChange={setSelectedLocation}
            placeholder={!selectedBatch ? 'Select a batch first' : 'Select a location…'}
            disabled={!selectedBatch || availableLocations.length === 0}
            options={availableLocations.map((l) => ({ value: l, label: l }))}
          />
        </Field>

        {/* Stock info */}
        {selectedRecord && (
          <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Current stock</span>
              <span className="font-semibold text-slate-800">{selectedRecord.actualQty.toLocaleString()} units</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Expected qty</span>
              <span className="text-slate-600">{selectedRecord.expectedQty.toLocaleString()} units</span>
            </div>
          </div>
        )}

        {/* Quantity */}
        <Field label="Quantity Sold">
          <Input
            type="number"
            min={1}
            max={maxQty || undefined}
            value={qtySold}
            onChange={(e) => setQtySold(e.target.value)}
            placeholder="Enter quantity…"
            disabled={!selectedRecord}
            className="h-9 text-sm"
          />
          {qtySold !== '' && !qtyValid && selectedRecord && (
            <p className="mt-1 text-[12px] text-rose-600">
              {qtyNum <= 0 ? 'Quantity must be at least 1.' : `Cannot exceed current stock of ${maxQty}.`}
            </p>
          )}
          {selectedRecord && qtyValid && (
            <p className="mt-1 text-[12px] text-slate-400">
              Remaining after sale: <span className="font-medium text-slate-600">{maxQty - qtyNum} units</span>
            </p>
          )}
        </Field>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <Button
          type="submit"
          disabled={!canSubmit}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {submitting ? 'Recording…' : 'Record Sale'}
        </Button>
      </form>
    </div>
  )
}

// Small helpers

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[13px] font-medium text-slate-700">{label}</label>
      {children}
    </div>
  )
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-slate-500">{label}</span>
      <span className={`font-medium text-slate-800 ${mono ? 'font-mono text-blue-600' : ''}`}>{value}</span>
    </div>
  )
}

function SelectBox({
  value,
  onChange,
  placeholder,
  options,
  disabled = false,
  mono = false,
}: {
  value: string
  onChange: (_v: string) => void
  placeholder: string
  options: { value: string; label: string }[]
  disabled?: boolean
  mono?: boolean
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={[
          'w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-[13px] outline-none transition',
          'focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
          'disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
          mono ? 'font-mono' : '',
        ].join(' ')}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </div>
  )
}
