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
import type { Drug } from '../types/drug'
import type { useDrugs } from '../hooks/useDrugs'

// ─ Schema ───────────────────────────────────────────────────────────────────
const schema = z.object({
  drugName: z.string().min(1, 'Drug name is required').max(200, 'Name too long'),
  strength: z.string().max(100, 'Too long').optional(),
  form:     z.string().max(100, 'Too long').optional(),
})

type FormValues = {
  drugName: string
  strength?: string
  form?: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass a Drug to edit; omit for create mode */
  drug?: Drug
  addDrug: ReturnType<typeof useDrugs>['addDrug']
  updateDrug: ReturnType<typeof useDrugs>['updateDrug']
}

// ─ Shared input class ───────────────────────────────────────────────────────
const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

// ─ Component ────────────────────────────────────────────────────────────────
export default function DrugFormDialog({ open, onOpenChange, drug, addDrug, updateDrug }: Props) {
  const isEdit = drug !== undefined
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: { drugName: '', strength: '', form: '' },
  })

  // Populate form when editing
  useEffect(() => {
    if (drug) {
      form.reset({ drugName: drug.drugName, strength: drug.strength ?? '', form: drug.form ?? '' })
    } else {
      form.reset({ drugName: '', strength: '', form: '' })
    }
  }, [drug, open]) // eslint-disable-line react-hooks/exhaustive-deps

  const { isSubmitting } = form.formState

  async function onSubmit(values: FormValues) {
    setSubmitError(null)
    const payload = {
      drugName: values.drugName,
      strength: values.strength || undefined,
      form:     values.form     || undefined,
    }
    const result = isEdit
      ? await updateDrug(drug!.drugId!, payload)
      : await addDrug(payload)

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
                {isEdit ? 'Edit Drug' : 'New Drug'}
              </DialogPrimitive.Dialog.Title>
              <DialogPrimitive.Dialog.Description className="mt-0.5 text-[12px] text-slate-500">
                {isEdit ? 'Update the product definition' : 'Add a new drug to the registry'}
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

                {/* Drug Name */}
                <FormField
                  control={form.control}
                  name="drugName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Drug Name <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <input type="text" placeholder="e.g. Amoxicillin" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Strength */}
                <FormField
                  control={form.control}
                  name="strength"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Strength <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <input type="text" placeholder="e.g. 500mg" className={inputCls} {...field} />
                      </FormControl>
                      <FormMessage className="text-[12px] text-rose-500" />
                    </FormItem>
                  )}
                />

                {/* Form */}
                <FormField
                  control={form.control}
                  name="form"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                        Form <span className="normal-case font-normal text-slate-400">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <select className={inputCls} value={field.value} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref}>
                          <option value="">Select a form…</option>
                          <option value="Tablet">Tablet</option>
                          <option value="Capsule">Capsule</option>
                          <option value="Syrup">Syrup</option>
                          <option value="Injection">Injection</option>
                          <option value="Cream">Cream</option>
                          <option value="Drops">Drops</option>
                          <option value="Inhaler">Inhaler</option>
                          <option value="Patch">Patch</option>
                          <option value="Other">Other</option>
                        </select>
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
                    <><PlusCircle className="h-4 w-4" /> Add Drug</>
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
