import { useEffect, useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, Loader2, X } from 'lucide-react'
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
import type { DiscrepancyReport } from '../types/discrepancyReport'

const DISCREPANCY_TYPES = [
  'QUANTITY_MISMATCH',
  'DAMAGED_GOODS',
  'MISSING_BATCH',
  'WRONG_DRUG',
  'EXPIRED_DRUG',
  'OTHER',
] as const

const SEVERITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const

const schema = z.object({
  discrepancyType: z.enum(DISCREPANCY_TYPES),
  severityLevel:   z.enum(SEVERITY_LEVELS),
  drugId:          z.coerce.number().int().positive().optional().or(z.literal('')),
  batchNo:         z.string().max(100).optional(),
  shipmentId:      z.coerce.number().int().positive().optional().or(z.literal('')),
})

type FormValues = {
  discrepancyType: typeof DISCREPANCY_TYPES[number]
  severityLevel:   typeof SEVERITY_LEVELS[number]
  drugId?:         number | ''
  batchNo?:        string
  shipmentId?:     number | ''
}

interface Prefill {
  drugId?: number
  batchNo?: string
  shipmentId?: number
  discrepancyType?: typeof DISCREPANCY_TYPES[number]
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  facilityId: number
  prefill?: Prefill
  createReport: (report: Omit<DiscrepancyReport, 'reportId' | 'createdTimestamp'>) => Promise<{ ok: boolean; error?: string }>
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

const TYPE_LABELS: Record<typeof DISCREPANCY_TYPES[number], string> = {
  QUANTITY_MISMATCH: 'Quantity Mismatch',
  DAMAGED_GOODS:     'Damaged Goods',
  MISSING_BATCH:     'Missing Batch',
  WRONG_DRUG:        'Wrong Drug',
  EXPIRED_DRUG:      'Expired Drug',
  OTHER:             'Other',
}

export default function DiscrepancyReportFormDialog({ open, onOpenChange, facilityId, prefill, createReport }: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: {
      discrepancyType: 'QUANTITY_MISMATCH',
      severityLevel:   'MEDIUM',
      drugId:          '',
      batchNo:         '',
      shipmentId:      '',
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        discrepancyType: prefill?.discrepancyType ?? 'QUANTITY_MISMATCH',
        severityLevel:   'MEDIUM',
        drugId:          prefill?.drugId ?? '',
        batchNo:         prefill?.batchNo ?? '',
        shipmentId:      prefill?.shipmentId ?? '',
      })
      setSubmitError(null)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const { isSubmitting } = form.formState

  async function onSubmit(values: FormValues) {
    setSubmitError(null)
    const result = await createReport({
      facilityId,
      discrepancyType: values.discrepancyType,
      severityLevel:   values.severityLevel,
      drugId:          values.drugId !== '' ? Number(values.drugId) : null,
      batchNo:         values.batchNo || null,
      shipmentId:      values.shipmentId !== '' ? Number(values.shipmentId) : null,
      status:          'OPEN',
    })
    if (result.ok) {
      onOpenChange(false)
    } else {
      setSubmitError(result.error ?? 'Something went wrong')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white shadow-xl outline-none duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <DialogPrimitive.Title className="text-[15px] font-bold text-slate-800">
                File Discrepancy Report
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-[12px] text-slate-500">
                This report will be flagged for auditor review.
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

                {/* Discrepancy Type */}
                <FormField
                  control={form.control}
                  name="discrepancyType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Discrepancy Type <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <select className={inputCls} {...field}>
                          {DISCREPANCY_TYPES.map(t => (
                            <option key={t} value={t}>{TYPE_LABELS[t]}</option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Severity Level */}
                <FormField
                  control={form.control}
                  name="severityLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Severity <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <select className={inputCls} {...field}>
                          {SEVERITY_LEVELS.map(s => (
                            <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Shipment ID */}
                <FormField
                  control={form.control}
                  name="shipmentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Shipment ID <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input
                          type="number"
                          placeholder="e.g. 1042"
                          className={inputCls}
                          {...field}
                          value={field.value ?? ''}
                        />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Drug ID */}
                <FormField
                  control={form.control}
                  name="drugId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Drug ID <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input
                          type="number"
                          placeholder="e.g. 7"
                          className={inputCls}
                          {...field}
                          value={field.value ?? ''}
                        />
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
                        Batch No <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input
                          type="text"
                          placeholder="e.g. BATCH-2024-001"
                          className={inputCls}
                          {...field}
                        />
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
                  onClick={() => onOpenChange(false)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                >
                  {isSubmitting
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</>
                    : <><AlertTriangle className="h-4 w-4" /> File Report</>
                  }
                </button>
              </div>
            </form>
          </Form>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}
