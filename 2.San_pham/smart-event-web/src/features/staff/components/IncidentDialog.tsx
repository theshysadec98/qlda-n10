import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { Zone } from '@/domain'
import { useReportIncident } from '../hooks'
import { incidentFormSchema, type IncidentFormValues } from '../lib'

const SELECT_CLASS =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive'

interface IncidentDialogProps {
  eventId: string
  zones: Zone[]
  onClose: () => void
}

/** "Báo sự cố" dialog (mount only while open): zone and description, recorded in the audit log. */
export function IncidentDialog({ eventId, zones, onClose }: IncidentDialogProps) {
  const report = useReportIncident()
  const { register, handleSubmit, formState: { errors } } = useForm<IncidentFormValues>({
    resolver: zodResolver(incidentFormSchema),
    defaultValues: { zoneId: '', description: '' },
  })
  const submit = handleSubmit((form) =>
    report.mutate({ eventId, zoneId: form.zoneId, description: form.description.trim() }, { onSuccess: onClose }),
  )
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Báo sự cố</DialogTitle>
          <DialogDescription>Mô tả ngắn gọn sự cố để ban tổ chức xử lý kịp thời.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="incident-zone">Khu vực</Label>
            <select id="incident-zone" className={SELECT_CLASS} aria-invalid={!!errors.zoneId} {...register('zoneId')}>
              <option value="">Chọn khu vực</option>
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
            {errors.zoneId && <p role="alert" className="text-sm text-destructive">{errors.zoneId.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="incident-description">Mô tả</Label>
            <Textarea id="incident-description" rows={4} aria-invalid={!!errors.description} {...register('description')} />
            {errors.description && <p role="alert" className="text-sm text-destructive">{errors.description.message}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={report.isPending}>Gửi báo cáo</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
