import { useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusCircle, Loader2, X } from 'lucide-react'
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
import type { useShipments } from '../hooks/useShipments'

// ── Schema ────────────────────────────────────────────────────────────────────

const STATUSES = ['PENDING', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'] as const

const schema = z.object({
  senderFacilityId:   z.coerce.number().int().min(1, 'Must be a positive integer'),
  receiverFacilityId: z.coerce.number().int().min(1, 'Must be a positive integer'),
  shipmentStatus:     z.enum(STATUSES),
  shipTimestamp:      z.string().optional(),
}).refine(d => d.senderFacilityId !== d.receiverFacilityId, {
  message: 'Sender and receiver must be different facilities',
  path: ['receiverFacilityId'],
})

type FormValues = {
  senderFacilityId:   number
  receiverFacilityId: number
  shipmentStatus:     typeof STATUSES[number]
  shipTimestamp?:     string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  addShipment: ReturnType<typeof useShipments>['addShipment']
}

// ── Shared input class ────────────────────────────────────────────────────────

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'

// ── Component ─────────────────────────────────────────────────────────────────

export default function NewShipmentDialog({ open, onOpenChange, addShipment }: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: {
      senderFacilityId:   '' as unknown as number,
      receiverFacilityId: '' as unknown as number,
      shipmentStatus:     'PENDING',
      shipTimestamp:      '',
    },
  })

  const { isSubmitting } = form.formState

  async function onSubmit(values: FormValues) {
    setSubmitError(null)
    const result = await addShipment({
      senderFacilityId:   values.senderFacilityId,
      receiverFacilityId: values.receiverFacilityId,
      shipmentStatus:     values.shipmentStatus,
      shipTimestamp:      values.shipTimestamp || null,
    })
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
        {/* Custom content panel — fully styled to match app */}
        <DialogPrimitive.Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white shadow-xl outline-none duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-[15px] font-bold text-slate-800">New Shipment</h2>
              <p className="mt-0.5 text-[12px] text-slate-500">Create a shipment between two facilities</p>
            </div>
            <DialogClose className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
              <X className="h-4 w-4" />
            </DialogClose>
          </div>

          {/* Body */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-4 px-6 py-5">

                {/* Sender */}
                <FormField
                  control={form.control}
                  name="senderFacilityId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Sender Facility ID
                      </FormLabel>
                      <FormControl>
                        <input type="number" min={1} placeholder="e.g. 1" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Receiver */}
                <FormField
                  control={form.control}
                  name="receiverFacilityId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Receiver Facility ID
                      </FormLabel>
                      <FormControl>
                        <input type="number" min={1} placeholder="e.g. 2" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Status */}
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
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Ship date */}
                <FormField
                  control={form.control}
                  name="shipTimestamp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Ship Date <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input type="datetime-local" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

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
                  disabled={isSubmitting}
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
        </DialogPrimitive.Dialog.Content>
      </DialogPortal>
    </Dialog>
  )
}
