import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Room, Session, Speaker } from '@/domain'
import { useUpsertSession } from '../hooks'
import {
  describeConflicts, draftConflicts, sessionFormSchema, sessionFormValues, toSessionInput, type SessionFormValues,
} from '../lib'
import { ConflictNotice } from './ConflictNotice'
import { SessionFormFields } from './SessionFormFields'

interface SessionDialogProps {
  /** Session being edited; undefined creates a new one. */
  session?: Session
  eventId: string
  rooms: Room[]
  speakers: Speaker[]
  /** Every session of the event, for the live conflict preview. */
  sessions: Session[]
  /** Room and day preselected for a new session. */
  defaultRoomId: string
  defaultDay: string
  onClose: () => void
  /** Called with the saved session just before the dialog closes. */
  onSaved?: (session: Session) => void
}

/** Add/edit session dialog (mount it only while open so the form starts from fresh values). Conflicts warn but never block saving. */
export function SessionDialog({ session, eventId, rooms, speakers, sessions, defaultRoomId, defaultDay, onClose, onSaved }: SessionDialogProps) {
  const save = useUpsertSession()
  const { register, control, handleSubmit, formState: { errors } } = useForm<SessionFormValues>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: sessionFormValues(session, defaultRoomId, defaultDay),
  })
  const values = useWatch({ control })
  const parsed = sessionFormSchema.safeParse(values)
  const preview = parsed.success ? draftConflicts(toSessionInput(parsed.data, eventId, session?.id), sessions) : []

  const submit = handleSubmit((form) =>
    save.mutate(toSessionInput(form, eventId, session?.id), {
      onSuccess: (saved) => {
        onSaved?.(saved)
        onClose()
      },
    }),
  )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{session ? 'Sửa phiên' : 'Thêm phiên'}</DialogTitle>
          <DialogDescription>Phiên trùng phòng hoặc diễn giả vẫn lưu được; hệ thống chỉ cảnh báo.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="space-y-4">
          <SessionFormFields
            register={register}
            control={control}
            errors={errors}
            rooms={rooms}
            speakers={speakers}
            currentTrack={session?.track}
          />
          <ConflictNotice role="status" title="Phiên này đang bị trùng" lines={describeConflicts(preview, rooms, speakers)} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={save.isPending}>{session ? 'Lưu thay đổi' : 'Thêm phiên'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
