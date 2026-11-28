import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Shift, Staff, Zone } from '@/domain'
import { formatTime } from '@/lib/domain/format'
import { useAssignShift } from '../hooks'
import {
  overlappingShifts, POSITION_STATUS, shiftFormSchema, shiftFormValues, toShiftInput, type ShiftFormValues,
} from '../lib'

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

interface ShiftDialogProps {
  staff: Staff[]
  zones: Zone[]
  /** Every shift of the event, to warn about overlaps. */
  shifts: Shift[]
  /** Day (`yyyy-MM-dd`) the new shift starts on by default. */
  defaultDay: string
  onClose: () => void
  /** Called with the created shift just before the dialog closes. */
  onAssigned: (shift: Shift) => void
}

/** "Phân công ca" dialog (mount only while open). Overlapping an existing shift of the same person warns but does not block. */
export function ShiftDialog({ staff, zones, shifts, defaultDay, onClose, onAssigned }: ShiftDialogProps) {
  const assign = useAssignShift()
  const { register, control, handleSubmit, formState: { errors } } = useForm<ShiftFormValues>({
    resolver: zodResolver(shiftFormSchema),
    defaultValues: shiftFormValues(defaultDay),
  })
  const parsed = shiftFormSchema.safeParse(useWatch({ control }))
  const clashes = parsed.success ? overlappingShifts(toShiftInput(parsed.data), shifts) : []
  const zoneName = (id: string): string => zones.find((z) => z.id === id)?.name ?? 'khu vực khác'
  const person = parsed.success ? staff.find((s) => s.id === parsed.data.staffId) : undefined

  const submit = handleSubmit((form) =>
    assign.mutate(toShiftInput(form), {
      onSuccess: (shift) => {
        onAssigned(shift)
        onClose()
      },
    }),
  )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Phân công ca</DialogTitle>
          <DialogDescription>Chọn nhân sự, khu vực và khung giờ. Ca trùng giờ vẫn lưu được; hệ thống chỉ cảnh báo.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="space-y-4">
          <Field id="shift-staff" label="Nhân sự" error={errors.staffId?.message}>
            <select id="shift-staff" className={SELECT_CLASS} aria-invalid={!!errors.staffId} {...register('staffId')}>
              <option value="">Chọn nhân sự</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName} ({POSITION_STATUS[s.position].label})</option>
              ))}
            </select>
          </Field>
          <Field id="shift-zone" label="Khu vực" error={errors.zoneId?.message}>
            <select id="shift-zone" className={SELECT_CLASS} aria-invalid={!!errors.zoneId} {...register('zoneId')}>
              <option value="">Chọn khu vực</option>
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="shift-start" label="Bắt đầu" error={errors.startAt?.message}>
              <Input id="shift-start" type="datetime-local" aria-invalid={!!errors.startAt} {...register('startAt')} />
            </Field>
            <Field id="shift-end" label="Kết thúc" error={errors.endAt?.message}>
              <Input id="shift-end" type="datetime-local" aria-invalid={!!errors.endAt} {...register('endAt')} />
            </Field>
          </div>
          {clashes.length > 0 && (
            <div role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-medium">{person?.fullName ?? 'Nhân sự này'} đã có ca trùng giờ</p>
              <ul className="mt-1 list-disc pl-5">
                {clashes.map((c) => (
                  <li key={c.id}>{formatTime(c.startAt)} - {formatTime(c.endAt)} tại {zoneName(c.zoneId)}</li>
                ))}
              </ul>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={assign.isPending}>Phân công</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
