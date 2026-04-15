import { useEffect, useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusCircle, Pencil, Loader2, X } from 'lucide-react'
import { Dialog, DialogPortal, DialogOverlay, DialogClose } from '@/components/ui/dialog'
import { Dialog as DialogPrimitive } from 'radix-ui'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import type { InventoryRecord } from '../types/inventoryRecord'
import type { Drug } from '../types/drug'
import type { useInventoryRecord } from '../hooks/useInventoryRecord'
import { useDrugBatches } from '../hooks/useDrugBatches'

// Schema
const schema = z.object({
  storageLocation: z.string().min(1, 'Storage location is required'),
  drugId:          z.coerce.number().int().min(1, 'Drug ID must be a positive integer'),
  batchNo:         z.string().min(1, 'Batch number is required'),
  actualQty:       z.coerce.number().int().min(0, 'Cannot be negative'),
  expectedQty:     z.coerce.number().int().min(0, 'Cannot be negative'),
  lastCountTimestamp: z.string().optional(),
})

type FormValues = {
  storageLocation: string
  drugId: number
  batchNo: string
  actualQty: number
  expectedQty: number
  lastCountTimestamp?: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  record?: InventoryRecord
  drugs: Drug[]
  addRecord: ReturnType<typeof useInventoryRecord>['addRecord']
  updateRecord: ReturnType<typeof useInventoryRecord>['updateRecord']
}

// Shared input class
const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'

// Component
export default function InventoryRecordFormDialog({ open, onOpenChange, record, drugs, addRecord, updateRecord }: Props) {
  const isEdit = record !== undefined
  const [submitError, setSubmitError] = useState<string | null>(null)
  const { batches } = useDrugBatches()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: {
      storageLocation: '',
      drugId: '' as unknown as number,
      batchNo: '',
      actualQty: '' as unknown as number,
      expectedQty: '' as unknown as number,
      lastCountTimestamp: '',
    },
  })

  const selectedDrugId = Number(form.watch('drugId'))
  const availableBatches = batches.filter(b => b.drugId === selectedDrugId)

  // Clear batchNo when drugId changes in create mode
  useEffect(() => {
    if (!isEdit) form.setValue('batchNo', '')
  }, [selectedDrugId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (record) {
      form.reset({
        storageLocation: record.storageLocation,
        drugId: record.drugId,
        batchNo: record.batchNo,
        actualQty: record.actualQty,
        expectedQty: record.expectedQty,
        lastCountTimestamp: record.lastCountTimestamp
          ? record.lastCountTimestamp.slice(0, 16)
          : '',
      })
    } else {
      form.reset({
        storageLocation: '',
        drugId: '' as unknown as number,
        batchNo: '',
        actualQty: '' as unknown as number,
        expectedQty: '' as unknown as number,
        lastCountTimestamp: '',
      })
    }
  }, [record, open]) // eslint-disable-line react-hooks/exhaustive-deps

  const { isSubmitting } = form.formState

  function normalizeTs(ts: string | undefined): string | null {
    if (!ts) return null
    return ts.length === 16 ? `${ts}:00` : ts
  }

  async function onSubmit(values: FormValues) {
    setSubmitError(null)
    const payload: InventoryRecord = {
      storageLocation:    values.storageLocation,
      drugId:             values.drugId,
      batchNo:            values.batchNo,
      actualQty:          values.actualQty,
      expectedQty:        values.expectedQty,
      lastCountTimestamp: normalizeTs(values.lastCountTimestamp),
    }
    const result = isEdit ? await updateRecord(payload) : await addRecord(payload)
    if (result.ok) {
      form.reset()
      onOpenChange(false)
    } else {
      setSubmitError(result.error ?? 'Something went wrong')
    }
  }

  function handleOpenChange(next: boolean) {
    if (!next) { form.reset(); setSubmitError(null) }
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white shadow-xl outline-none duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <DialogPrimitive.Title className="text-[15px] font-bold text-slate-800">
                {isEdit ? 'Edit Record' : 'New Inventory Record'}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-[12px] text-slate-500">
                {isEdit ? 'Update quantities for this record' : 'Add a new inventory record'}
              </DialogPrimitive.Description>
            </div>
            <DialogClose className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
              <X className="h-4 w-4" />
            </DialogClose>
          </div>

          {/* Body */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-4 px-6 py-5">

                {/* Storage Location */}
                <FormField
                  control={form.control}
                  name="storageLocation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Storage Location <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <input
                          type="text"
                          placeholder="e.g. Shelf A-3"
                          className={inputCls}
                          disabled={isEdit}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Drug */}
                <FormField
                  control={form.control}
                  name="drugId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Drug <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        {drugs.length > 0 ? (
                          <select
                            className={inputCls}
                            value={field.value}
                            onChange={e => field.onChange(Number(e.target.value))}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            disabled={isEdit}
                          >
                            <option value="">Select a drug…</option>
                            {drugs.map(d => (
                              <option key={d.drugId} value={d.drugId}>
                                {d.drugName}{d.strength ? ` ${d.strength}` : ''}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="number"
                            min={1}
                            placeholder="Drug ID"
                            className={inputCls}
                            disabled={isEdit}
                            {...field}
                          />
                        )}
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Batch No */}
                <FormField
                  control={form.control}
                  name="batchNo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Batch Number <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <select
                          className={inputCls}
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                          disabled={isEdit || !selectedDrugId}
                        >
                          <option value="">
                            {!selectedDrugId
                              ? 'Select a drug first…'
                              : availableBatches.length === 0
                                ? 'No batches for this drug'
                                : 'Select a batch…'}
                          </option>
                          {availableBatches.map(b => (
                            <option key={b.batchNo} value={b.batchNo}>{b.batchNo}</option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Quantities side by side */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="actualQty"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                          Actual Qty <span className="text-rose-400">*</span>
                        </FormLabel>
                        <FormControl>
                          <input type="number" min={0} className={inputCls} {...field} />
                        </FormControl>
                        <FormMessage className="text-[12px] text-rose-500" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="expectedQty"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                          Expected Qty <span className="text-rose-400">*</span>
                        </FormLabel>
                        <FormControl>
                          <input type="number" min={0} className={inputCls} {...field} />
                        </FormControl>
                        <FormMessage className="text-[12px] text-rose-500" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Last Count Timestamp */}
                <FormField
                  control={form.control}
                  name="lastCountTimestamp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Last Count <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input type="datetime-local" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {submitError && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2.5 text-[12px] font-medium text-rose-600">
                    {submitError}
                  </p>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-6 py-4">
                <button
                  type="button"
                  onClick={() => handleOpenChange(false)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</>
                  ) : isEdit ? (
                    <><Pencil className="h-4 w-4" /> Save Changes</>
                  ) : (
                    <><PlusCircle className="h-4 w-4" /> Add Record</>
                  )}
                </button>
              </div>
            </form>
          </Form>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}
