import type { ReactNode } from 'react'
import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Room, Speaker } from '@/domain'
import { TRACKS, type SessionFormValues } from '../lib'

/** Native select styled like `Input` (reliable on touch devices). */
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

interface SessionFormFieldsProps {
  register: UseFormRegister<SessionFormValues>
  control: Control<SessionFormValues>
  errors: FieldErrors<SessionFormValues>
  rooms: Room[]
  speakers: Speaker[]
  /** Track of the edited session, offered even if it is not one of the standard tracks. */
  currentTrack?: string
}

/** Inputs of the session dialog: title, track, room, time range and speakers (checkboxes). */
export function SessionFormFields({ register, control, errors, rooms, speakers, currentTrack }: SessionFormFieldsProps) {
  const tracks: string[] = currentTrack && !TRACKS.some((t) => t === currentTrack) ? [...TRACKS, currentTrack] : [...TRACKS]
  return (
    <div className="space-y-4">
      <Field id="session-title" label="Tên phiên" error={errors.title?.message}>
        <Input id="session-title" aria-invalid={!!errors.title} {...register('title')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="session-track" label="Track" error={errors.track?.message}>
          <select id="session-track" className={SELECT_CLASS} aria-invalid={!!errors.track} {...register('track')}>
            <option value="">Chọn track</option>
            {tracks.map((track) => (
              <option key={track} value={track}>{track}</option>
            ))}
          </select>
        </Field>
        <Field id="session-room" label="Phòng" error={errors.roomId?.message}>
          <select id="session-room" className={SELECT_CLASS} aria-invalid={!!errors.roomId} {...register('roomId')}>
            <option value="">Chọn phòng</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>{room.name}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="session-start" label="Bắt đầu" error={errors.startAt?.message}>
          <Input id="session-start" type="datetime-local" aria-invalid={!!errors.startAt} {...register('startAt')} />
        </Field>
        <Field id="session-end" label="Kết thúc" error={errors.endAt?.message}>
          <Input id="session-end" type="datetime-local" aria-invalid={!!errors.endAt} {...register('endAt')} />
        </Field>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Diễn giả</legend>
        <Controller
          control={control}
          name="speakerIds"
          render={({ field }) => (
            <div className="grid max-h-40 gap-2 overflow-y-auto rounded-md border p-3 sm:grid-cols-2">
              {speakers.map((speaker) => {
                const id = `speaker-${speaker.id}`
                const checked = field.value.includes(speaker.id)
                return (
                  <div key={speaker.id} className="flex items-center gap-2">
                    <Checkbox
                      id={id}
                      checked={checked}
                      onCheckedChange={(next) =>
                        field.onChange(next === true ? [...field.value, speaker.id] : field.value.filter((s) => s !== speaker.id))
                      }
                    />
                    <Label htmlFor={id} className="font-normal">{speaker.name}</Label>
                  </div>
                )
              })}
            </div>
          )}
        />
      </fieldset>
    </div>
  )
}
