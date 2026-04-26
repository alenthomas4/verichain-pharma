import { useEffect, useMemo, useState } from 'react'
import { useFieldArray, useForm, type Resolver } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusCircle, Loader2, X, Trash2 } from 'lucide-react'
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
import type { useShipments } from '../hooks/useShipments'
import type { Facility } from '../types/facility'
import type { Drug } from '../types/drug'
import type { DrugBatch } from '../types/drugBatch'
import { authHeaders } from '../lib/auth'

// Schema

const STATUSES = ['PENDING', 'IN_TRANSIT', 'DELIVERED', 'DELAYED', 'CANCELLED'] as const

const shipmentItemSchema = z.object({
  drugId: z.coerce.number().int().min(1, 'Drug is required'),
  batchNo: z.string().trim().min(1, 'Batch is required'),
  qtyShipped: z.coerce.number().int().min(1, 'Quantity must be greater than 0'),
})

const schema = z.object({
  receiverFacilityId: z.coerce.number().int().min(1, 'Must be a positive integer'),
  shipmentStatus:     z.enum(STATUSES),
  items: z.array(shipmentItemSchema).min(1, 'At least one shipment item is required'),
}).superRefine((data, ctx) => {
  const seen = new Set<string>()
  data.items.forEach((item, index) => {
    const key = `${item.drugId}::${item.batchNo}`
    if (seen.has(key)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['items', index, 'batchNo'],
        message: 'Duplicate drug/batch row. Combine quantity instead.',
      })
      return
    }
    seen.add(key)
  })
})

type FormValues = {
  receiverFacilityId: number
  shipmentStatus:     typeof STATUSES[number]
  items: {
    drugId: number
    batchNo: string
    qtyShipped: number
  }[]
}

type MeResponse = {
  facilityId: number | null
}

interface Props {
  open: boolean
  onOpenChange: (_open: boolean) => void
  createShipmentWithItems: ReturnType<typeof useShipments>['createShipmentWithItems']
  facilities: Facility[]
  drugs: Drug[]
  batches: DrugBatch[]
}

// Shared input class

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'

// Component

export default function NewShipmentDialog({
  open,
  onOpenChange,
  createShipmentWithItems,
  facilities,
  drugs,
  batches,
}: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [senderFacilityId, setSenderFacilityId] = useState<number | null>(null)
  const [loadingSender, setLoadingSender] = useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: {
      receiverFacilityId: '' as unknown as number,
      shipmentStatus:     'PENDING',
      items: [{ drugId: '' as unknown as number, batchNo: '', qtyShipped: 1 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  })

  const { isSubmitting } = form.formState
  const watchedItems = form.watch('items')

  const receiverFacilities = useMemo(() => {
    const pharmacyOnly = facilities.filter(f => f.type === 'pharmacy')
    const candidates = pharmacyOnly.length > 0 ? pharmacyOnly : facilities
    return candidates.filter(f => f.facilityId != null && f.facilityId !== senderFacilityId)
  }, [facilities, senderFacilityId])

  const senderFacilityName = facilities.find(f => f.facilityId === senderFacilityId)?.name

  useEffect(() => {
    if (!open) return

    let cancelled = false
    async function fetchMe() {
      setLoadingSender(true)
      try {
        const res = await fetch('/api/auth/me', { headers: authHeaders() })
        if (!res.ok) throw new Error(`Failed to load user facility (${res.status})`)
        const me = await res.json() as MeResponse
        if (!cancelled) setSenderFacilityId(me.facilityId)
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Failed to load sender facility'
          setSubmitError(msg)
          setSenderFacilityId(null)
        }
      } finally {
        if (!cancelled) setLoadingSender(false)
      }
    }

    fetchMe()
    return () => {
      cancelled = true
    }
  }, [open])

  async function onSubmit(values: FormValues) {
    setSubmitError(null)
    if (!senderFacilityId) {
      setSubmitError('Your account is not scoped to a sender facility.')
      return
    }

    const result = await createShipmentWithItems({
      senderFacilityId,
      receiverFacilityId: values.receiverFacilityId,
      shipmentStatus:     values.shipmentStatus,
      items: values.items.map(item => ({
        drugId: Number(item.drugId),
        batchNo: item.batchNo,
        qtyShipped: Number(item.qtyShipped),
      })),
    })

    if (result.ok) {
      form.reset()
      onOpenChange(false)
    } else {
      setSubmitError(result.error ?? 'Something went wrong')
    }
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      form.reset()
      setSubmitError(null)
      setSenderFacilityId(null)
    }
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        {/* Custom content panel — fully styled to match app */}
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-5xl -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white shadow-xl outline-none duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <DialogPrimitive.Title className="text-[15px] font-bold text-slate-800">New Shipment</DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-[12px] text-slate-500">Create shipment header and line items</DialogPrimitive.Description>
            </div>
            <DialogClose className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
              <X className="h-4 w-4" />
            </DialogClose>
          </div>

          {/* Body */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-4 px-6 py-5">

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">Sender Facility</p>
                    <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700">
                      {loadingSender
                        ? 'Loading your facility...'
                        : senderFacilityId
                          ? `${senderFacilityName ?? 'Facility'} (#${senderFacilityId})`
                          : 'No sender facility assigned'}
                    </div>
                  </div>

                  <FormField
                    control={form.control}
                    name="receiverFacilityId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                          Receiver Facility
                        </FormLabel>
                        <FormControl>
                          <select
                            className={inputCls}
                            value={field.value ?? ''}
                            onChange={e => field.onChange(e.target.value === '' ? '' : Number(e.target.value))}
                            onBlur={field.onBlur}
                            ref={field.ref}
                          >
                            <option value="">Select a receiving facility...</option>
                            {receiverFacilities.map(f => (
                              <option key={f.facilityId} value={f.facilityId}>{f.name}</option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage className="text-[12px] text-rose-500" />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="shipmentStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Status
                      </FormLabel>
                      <FormControl>
                        <select
                          className={inputCls}
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                        >
                          <option value="PENDING">Pending</option>
                          <option value="IN_TRANSIT">In Transit</option>
                          <option value="DELIVERED">Delivered</option>
                          <option value="DELAYED">Delayed</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                <div className="rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                    <div>
                      <p className="text-[13px] font-semibold text-slate-800">Shipment Items</p>
                      <p className="text-[12px] text-slate-500">Add at least one line item from the drug directory.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => append({ drugId: '' as unknown as number, batchNo: '', qtyShipped: 1 })}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-[12px] font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      + Add Item
                    </button>
                  </div>

                  <div className="space-y-3 p-4">
                    {fields.map((field, index) => {
                      const selectedDrugId = Number(watchedItems?.[index]?.drugId)
                      const batchOptions = batches.filter(b => b.drugId === selectedDrugId)

                      return (
                        <div key={field.id} className="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-[72px_1fr_1fr_120px_40px] md:items-end">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Line</p>
                            <p className="mt-2 text-[13px] font-semibold text-slate-700">{index + 1}</p>
                          </div>

                          <FormField
                            control={form.control}
                            name={`items.${index}.drugId`}
                            render={({ field: itemField }) => (
                              <FormItem>
                                <FormLabel className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Drug</FormLabel>
                                <FormControl>
                                  <select
                                    className={inputCls}
                                    value={itemField.value ?? ''}
                                    onChange={e => {
                                      const nextDrug = e.target.value === '' ? '' : Number(e.target.value)
                                      itemField.onChange(nextDrug)
                                      form.setValue(`items.${index}.batchNo`, '')
                                    }}
                                    onBlur={itemField.onBlur}
                                    ref={itemField.ref}
                                  >
                                    <option value="">Select drug...</option>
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

                          <FormField
                            control={form.control}
                            name={`items.${index}.batchNo`}
                            render={({ field: itemField }) => (
                              <FormItem>
                                <FormLabel className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Batch</FormLabel>
                                <FormControl>
                                  <select
                                    className={inputCls}
                                    value={itemField.value}
                                    onChange={itemField.onChange}
                                    onBlur={itemField.onBlur}
                                    ref={itemField.ref}
                                    disabled={!selectedDrugId}
                                  >
                                    <option value="">{selectedDrugId ? 'Select batch...' : 'Select drug first'}</option>
                                    {batchOptions.map(b => (
                                      <option key={b.batchNo} value={b.batchNo}>{b.batchNo}</option>
                                    ))}
                                  </select>
                                </FormControl>
                                <FormMessage className="text-[12px] text-rose-500" />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`items.${index}.qtyShipped`}
                            render={({ field: itemField }) => (
                              <FormItem>
                                <FormLabel className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Qty</FormLabel>
                                <FormControl>
                                  <input type="number" min={1} className={inputCls} {...itemField} />
                                </FormControl>
                                <FormMessage className="text-[12px] text-rose-500" />
                              </FormItem>
                            )}
                          />

                          <button
                            type="button"
                            onClick={() => remove(index)}
                            disabled={fields.length === 1}
                            className="mb-1 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label={`Remove line ${index + 1}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Server error */}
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
                  disabled={isSubmitting || loadingSender}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</>
                  ) : (
                    <><PlusCircle className="h-4 w-4" /> Create Shipment</>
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
