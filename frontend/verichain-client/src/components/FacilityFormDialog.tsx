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
import type { Facility, FacilityType } from '../types/facility'
import type { useFacilities } from '../hooks/useFacilities'
import { useCompanies } from '../hooks/useCompanies'

// Schema
const FACILITY_TYPES = ['pharmacy', 'warehouse', 'manufacturing_site'] as const

const schema = z.object({
  name:        z.string().min(1, 'Name is required').max(255, 'Name too long'),
  pCompanyId:  z.coerce.number().int().min(1, 'Company ID must be a positive integer'),
  address:     z.string().max(255, 'Address too long').optional(),
  type:        z.enum(FACILITY_TYPES),
})

type FormValues = {
  name: string
  pCompanyId: number
  address?: string
  type: FacilityType
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  facility?: Facility
  addFacility: ReturnType<typeof useFacilities>['addFacility']
  updateFacility: ReturnType<typeof useFacilities>['updateFacility']
}

// Shared input class
const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

// Component
export default function FacilityFormDialog({ open, onOpenChange, facility, addFacility, updateFacility }: Props) {
  const isEdit = facility !== undefined
  const [submitError, setSubmitError] = useState<string | null>(null)
  const { companies } = useCompanies()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: {
      name: '',
      pCompanyId: '' as unknown as number,
      address: '',
      type: 'pharmacy',
    },
  })

  useEffect(() => {
    if (facility) {
      form.reset({
        name:       facility.name,
        pCompanyId: facility.pCompanyId,
        address:    facility.address ?? '',
        type:       facility.type,
      })
    } else {
      form.reset({ name: '', pCompanyId: '' as unknown as number, address: '', type: 'pharmacy' })
    }
  }, [facility, open]) // eslint-disable-line react-hooks/exhaustive-deps

  const { isSubmitting } = form.formState

  async function onSubmit(values: FormValues) {
    setSubmitError(null)
    const payload = {
      name:       values.name,
      pCompanyId: values.pCompanyId,
      address:    values.address || undefined,
      type:       values.type,
    }
    const result = isEdit
      ? await updateFacility(facility!.facilityId!, payload)
      : await addFacility(payload)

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
                {isEdit ? 'Edit Facility' : 'New Facility'}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-[12px] text-slate-500">
                {isEdit ? 'Update facility details' : 'Register a new facility'}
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

                {/* Name */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Facility Name <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <input type="text" placeholder="e.g. North Warehouse" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Type */}
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Type <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <select className={inputCls} value={field.value} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref}>
                          <option value="pharmacy">Pharmacy</option>
                          <option value="warehouse">Warehouse</option>
                          <option value="manufacturing_site">Manufacturing Site</option>
                        </select>
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Company */}
                <FormField
                  control={form.control}
                  name="pCompanyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Company <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <select
                          className={inputCls}
                          value={field.value ?? ''}
                          onChange={e => field.onChange(e.target.value === '' ? '' : Number(e.target.value))}
                          onBlur={field.onBlur}
                          ref={field.ref}
                        >
                          <option value="">Select a company…</option>
                          {companies.map(c => (
                            <option key={c.companyId} value={c.companyId}>{c.companyName}</option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Address */}
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Address <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input type="text" placeholder="e.g. 123 Main St, Calgary" className={inputCls} {...field} />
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
                    <><PlusCircle className="h-4 w-4" /> Add Facility</>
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
