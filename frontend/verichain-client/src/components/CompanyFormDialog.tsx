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
import type { PharmaceuticalCompany } from '../types/company'
import type { useCompanies } from '../hooks/useCompanies'

const schema = z.object({
  companyName:       z.string().min(1, 'Name is required').max(255, 'Name too long'),
  headOfficeAddress: z.string().max(255, 'Address too long').optional(),
})

type FormValues = {
  companyName: string
  headOfficeAddress?: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  company?: PharmaceuticalCompany
  addCompany: ReturnType<typeof useCompanies>['addCompany']
  updateCompany: ReturnType<typeof useCompanies>['updateCompany']
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

export default function CompanyFormDialog({ open, onOpenChange, company, addCompany, updateCompany }: Props) {
  const isEdit = company !== undefined
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: { companyName: '', headOfficeAddress: '' },
  })

  useEffect(() => {
    if (company) {
      form.reset({ companyName: company.companyName, headOfficeAddress: company.headOfficeAddress ?? '' })
    } else {
      form.reset({ companyName: '', headOfficeAddress: '' })
    }
  }, [company, open]) // eslint-disable-line react-hooks/exhaustive-deps

  const { isSubmitting } = form.formState

  async function onSubmit(values: FormValues) {
    setSubmitError(null)
    const payload = {
      companyName:       values.companyName,
      headOfficeAddress: values.headOfficeAddress || undefined,
    }
    const result = isEdit
      ? await updateCompany(company!.companyId!, payload)
      : await addCompany(payload)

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
                {isEdit ? 'Edit Company' : 'New Company'}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-[12px] text-slate-500">
                {isEdit ? 'Update company details' : 'Register a pharmaceutical company'}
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
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Company Name <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <input type="text" placeholder="e.g. Pfizer Canada" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Address */}
                <FormField
                  control={form.control}
                  name="headOfficeAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Head Office Address <span className="normal-case font-normal text-slate-400">(optional)</span>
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
                    <><PlusCircle className="h-4 w-4" /> Add Company</>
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
