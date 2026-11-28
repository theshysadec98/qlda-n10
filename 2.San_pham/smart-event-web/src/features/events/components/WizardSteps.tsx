import type { ReactNode } from 'react'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatDateTime } from '@/lib/domain/format'
import { toEventInput, type WizardValues } from '../lib'

interface StepProps {
  register: UseFormRegister<WizardValues>
  errors: FieldErrors<WizardValues>
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

/** Step 1: name and venue. */
export function InfoStep({ register, errors }: StepProps) {
  return (
    <div className="space-y-4">
      <Field id="name" label="Tên sự kiện" error={errors.name?.message}>
        <Input id="name" aria-invalid={!!errors.name} {...register('name')} />
      </Field>
      <Field id="venue" label="Địa điểm" error={errors.venue?.message}>
        <Input id="venue" aria-invalid={!!errors.venue} {...register('venue')} />
      </Field>
    </div>
  )
}

/** Step 2: capacity and time range. */
export function CapacityStep({ register, errors }: StepProps) {
  return (
    <div className="space-y-4">
      <Field id="capacity" label="Sức chứa (người)" error={errors.capacity?.message}>
        <Input id="capacity" type="number" min={1} inputMode="numeric" aria-invalid={!!errors.capacity} {...register('capacity', { valueAsNumber: true })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="startAt" label="Bắt đầu" error={errors.startAt?.message}>
          <Input id="startAt" type="datetime-local" aria-invalid={!!errors.startAt} {...register('startAt')} />
        </Field>
        <Field id="endAt" label="Kết thúc" error={errors.endAt?.message}>
          <Input id="endAt" type="datetime-local" aria-invalid={!!errors.endAt} {...register('endAt')} />
        </Field>
      </div>
    </div>
  )
}

/** Step 3: read-only summary of what will be created. */
export function SummaryStep({ values }: { values: WizardValues }) {
  const input = toEventInput(values)
  const rows: [string, string][] = [
    ['Tên sự kiện', input.name],
    ['Địa điểm', input.venue],
    ['Sức chứa', `${input.capacity.toLocaleString('vi-VN')} người`],
    ['Bắt đầu', formatDateTime(input.startAt)],
    ['Kết thúc', formatDateTime(input.endAt)],
  ]
  return (
    <dl className="divide-y rounded-lg border text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium break-words text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
