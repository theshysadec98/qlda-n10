import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BUDGET_CATEGORIES, type BudgetItem } from '@/domain'
import { useUpsertBudgetItem } from '../hooks'
import { budgetFormSchema, budgetFormValues, CATEGORY_LABEL, toBudgetInput, type BudgetFormValues } from '../lib'

const SELECT_CLASS =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive'

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

interface BudgetItemDialogProps {
  eventId: string
  /** Item to edit; omit to add a new one. */
  item?: BudgetItem
  onClose: () => void
}

/** Add/edit dialog for a budget item (mount only while open). Money accepts "1.250.000". */
export function BudgetItemDialog({ eventId, item, onClose }: BudgetItemDialogProps) {
  const upsert = useUpsertBudgetItem()
  const { register, handleSubmit, formState: { errors } } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: budgetFormValues(item),
  })
  const submit = handleSubmit((form) => upsert.mutate(toBudgetInput(form, eventId, item?.id), { onSuccess: onClose }))
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item ? 'Sửa hạng mục ngân sách' : 'Thêm hạng mục ngân sách'}</DialogTitle>
          <DialogDescription>Nhập số tiền bằng số nguyên VND, có thể ngăn cách hàng nghìn bằng dấu chấm (1.250.000).</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="space-y-4">
          <Field id="budget-category" label="Danh mục" error={errors.category?.message}>
            <select id="budget-category" className={SELECT_CLASS} aria-invalid={!!errors.category} {...register('category')}>
              <option value="">Chọn danh mục</option>
              {BUDGET_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </select>
          </Field>
          <Field id="budget-name" label="Tên hạng mục" error={errors.name?.message}>
            <Input id="budget-name" aria-invalid={!!errors.name} {...register('name')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="budget-planned" label="Dự toán (₫)" error={errors.planned?.message}>
              <Input id="budget-planned" inputMode="numeric" aria-invalid={!!errors.planned} {...register('planned')} />
            </Field>
            <Field id="budget-actual" label="Thực chi (₫)" error={errors.actual?.message}>
              <Input id="budget-actual" inputMode="numeric" aria-invalid={!!errors.actual} {...register('actual')} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={upsert.isPending}>Lưu</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
