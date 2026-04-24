import { useEffect, useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusCircle, Pencil, Loader2, X } from 'lucide-react'
import { Dialog, DialogPortal, DialogOverlay, DialogClose } from '@/components/ui/dialog'
import * as DialogPrimitive from 'radix-ui'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import type { DrugBatch } from '../types/drugBatch'
import type { Drug } from '../types/drug'
import type { useDrugBatches } from '../hooks/useDrugBatches'

// ─ Schema ───────────────────────────────────────────────────────────────────
const schema = z.object({
  batchNo:             z.string().min(1, 'Batch number is required').max(100, 'Too long'),
  drugId:              z.coerce.number().int().min(1, 'Must select a drug'),
  manufactureDate:     z.string().optional(),
  expiryDate:          z.string().optional(),
  initialQtyProduced:  z.coerce.number().int().min(0, 'Must be ≥ 0').optional(),
}).refine(d => {
  if (d.manufactureDate && d.expiryDate) {
    return new Date(d.expiryDate) > new Date(d.manufactureDate)
  }
  return true
}, {
  message: 'Expiry date must be after manufacture date',
  path: ['expiryDate'],
})

type FormValues = {
  batchNo: string
  drugId: number
  manufactureDate?: string
  expiryDate?: string
  initialQtyProduced?: number
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass a DrugBatch to edit; omit for create mode */
  batch?: DrugBatch
  drugs: Drug[]
  addBatch: ReturnType<typeof useDrugBatches>['addBatch']
  updateBatch: ReturnType<typeof useDrugBatches>['updateBatch']
  /** Pre-select a drugId when creating from within a drug context */
  defaultDrugId?: number
}

// ─ Shared input class ───────────────────────────────────────────────────────
const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'

// ─ Component ────────────────────────────────────────────────────────────────
export default function DrugBatchFormDialog({
  open, onOpenChange, batch, drugs, addBatch, updateBatch, defaultDrugId,
}: Props) {
  const isEdit = batch !== undefined
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: {
      batchNo:            '',
      drugId:             defaultDrugId ?? ('' as unknown as number),
      manufactureDate:    '',
      expiryDate:         '',
      initialQtyProduced: '' as unknown as number,
    },
  })

  useEffect(() => {
    if (batch) {
      form.reset({
        batchNo:            batch.batchNo,
        drugId:             batch.drugId,
        manufactureDate:    batch.manufactureDate ?? '',
        expiryDate:         batch.expiryDate      ?? '',
        initialQtyProduced: batch.initialQtyProduced,
      })
    } else {
      form.reset({
        batchNo:            '',
        drugId:             defaultDrugId ?? ('' as unknown as number),
        manufactureDate:    '',
        expiryDate:         '',
        initialQtyProduced: '' as unknown as number,
      })
    }
  }, [batch, open, defaultDrugId]) // eslint-disable-line react-hooks/exhaustive-deps

  const { isSubmitting } = form.formState

  async function onSubmit(values: FormValues) {
    setSubmitError(null)
    const payload: DrugBatch = {
      batchNo:            values.batchNo,
      drugId:             values.drugId,
      manufactureDate:    values.manufactureDate  || undefined,
      expiryDate:         values.expiryDate       || undefined,
      initialQtyProduced: values.initialQtyProduced !== undefined && String(values.initialQtyProduced) !== ''
        ? Number(values.initialQtyProduced)
        : undefined,
    }
    const result = isEdit
      ? await updateBatch(batch!.batchNo, payload)
      : await addBatch(payload)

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
        <DialogPrimitive.Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white shadow-xl outline-none duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <DialogPrimitive.Dialog.Title className="text-[15px] font-bold text-slate-800">
                {isEdit ? 'Edit Drug Batch' : 'New Drug Batch'}
              </DialogPrimitive.Dialog.Title>
              <DialogPrimitive.Dialog.Description className="mt-0.5 text-[12px] text-slate-500">
                {isEdit ? 'Update manufactured lot details' : 'Register a new manufactured lot'}
              </DialogPrimitive.Dialog.Description>
            </div>
            <DialogClose className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
              <X className="h-4 w-4" />
            </DialogClose>
          </div>

          {/* Body */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-4 px-6 py-5">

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
                        <input
                          type="text"
                          placeholder="e.g. BT-20250101"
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
                        <select
                          className={inputCls}
                          value={field.value}
                          onChange={field.onChange}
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
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Manufacture Date */}
                <FormField
                  control={form.control}
                  name="manufactureDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Manufacture Date <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input type="date" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Expiry Date */}
                <FormField
                  control={form.control}
                  name="expiryDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Expiry Date <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input type="date" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Initial Qty */}
                <FormField
                  control={form.control}
                  name="initialQtyProduced"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Initial Qty Produced <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input type="number" min={0} placeholder="e.g. 10000" className={inputCls} {...field} />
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
                    <><PlusCircle className="h-4 w-4" /> Add Batch</>
                  )}
                </button>
              </div>
            </form>
          </Form>
        </DialogPrimitive.Dialog.Content>
      </DialogPortal>
    </Dialog>
  )
}
