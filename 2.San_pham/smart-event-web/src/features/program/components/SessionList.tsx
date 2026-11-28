import { CalendarMinus, CalendarPlus, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Room, Session, Speaker } from '@/domain'
import { formatDate, formatTime } from '@/lib/domain/format'
import { groupByDay, overlappingSessions } from '../lib'

/** Personal schedule controls; absent for roles without a schedule (staff). */
export interface ScheduleControls {
  /** Sessions currently in the attendee's schedule. */
  mine: Session[]
  onToggle: (session: Session) => void
  pending: boolean
}

interface SessionListProps {
  sessions: Session[]
  rooms: Room[]
  speakers: Speaker[]
  schedule?: ScheduleControls
}

/** Sessions grouped by day then by time, each with room, track, speakers and the add/remove-from-schedule button. */
export function SessionList({ sessions, rooms, speakers, schedule }: SessionListProps) {
  const roomName = (s: Session): string => rooms.find((r) => r.id === s.roomId)?.name ?? ''
  const speakerNames = (s: Session): string =>
    s.speakerIds.map((id) => speakers.find((sp) => sp.id === id)?.name).filter((n): n is string => !!n).join(', ')
  return (
    <div className="space-y-6">
      {groupByDay(sessions).map(({ day, sessions: ofDay }) => (
        <section key={day} aria-label={`Ngày ${formatDate(`${day}T12:00:00`)}`} className="space-y-2">
          <h2 className="text-base font-semibold text-slate-900">Ngày {formatDate(`${day}T12:00:00`)}</h2>
          <ul className="divide-y rounded-lg border bg-white">
            {ofDay.map((session) => {
              const inSchedule = schedule?.mine.some((m) => m.id === session.id) ?? false
              const clashes = schedule ? overlappingSessions(session, schedule.mine) : []
              return (
                <li key={session.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium text-slate-900">{session.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatTime(session.startAt)} - {formatTime(session.endAt)} · {roomName(session)}
                    </p>
                    {speakerNames(session) && <p className="text-sm text-muted-foreground">Diễn giả: {speakerNames(session)}</p>}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Badge variant="secondary">{session.track}</Badge>
                      {clashes.length > 0 && (
                        <Badge variant="outline" className="max-w-full shrink whitespace-normal border-amber-300 bg-amber-50 text-left text-amber-800 [&>svg]:shrink-0">
                          <TriangleAlert aria-hidden /> Trùng giờ với: {clashes.map((c) => c.title).join(', ')}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {schedule && (
                    <ScheduleButton session={session} inSchedule={inSchedule} schedule={schedule} />
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

function ScheduleButton({ session, inSchedule, schedule }: { session: Session; inSchedule: boolean; schedule: ScheduleControls }): ReactNode {
  return (
    <Button
      variant={inSchedule ? 'outline' : 'default'}
      size="sm"
      disabled={schedule.pending}
      onClick={() => schedule.onToggle(session)}
      aria-label={`${inSchedule ? 'Bỏ khỏi lịch' : 'Thêm vào lịch'}: ${session.title}`}
      className="shrink-0 self-start"
    >
      {inSchedule ? <CalendarMinus aria-hidden /> : <CalendarPlus aria-hidden />}
      {inSchedule ? 'Bỏ khỏi lịch' : 'Thêm vào lịch'}
    </Button>
  )
}
