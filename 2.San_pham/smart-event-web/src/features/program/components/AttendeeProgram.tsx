import { toast } from 'sonner'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import type { Room, Session, Speaker } from '@/domain'
import { useSession } from '@/stores/session'
import { useAttendee, useProgramData, useToggleSchedule } from '../hooks'
import { overlappingSessions } from '../lib'
import { ProgramBrowser } from './ProgramBrowser'

interface ProgramData {
  sessions: Session[]
  rooms: Room[]
  speakers: Speaker[]
}

/** Schedule wiring of one attendee: loads the profile and warns when an added session overlaps the schedule. */
function ScheduledProgram({ attendeeId, data }: { attendeeId: string; data: ProgramData }) {
  const attendee = useAttendee(attendeeId)
  const toggle = useToggleSchedule(attendeeId)
  if (attendee.isError) return <ErrorState error={attendee.error} onRetry={() => void attendee.refetch()} />
  if (!attendee.data) return <LoadingState />

  const ids = new Set(attendee.data.scheduleSessionIds)
  const mine = data.sessions.filter((s) => ids.has(s.id))
  const onToggle = (session: Session) => {
    const clashes = ids.has(session.id) ? [] : overlappingSessions(session, mine)
    toggle.mutate(session, {
      onSuccess: () => {
        if (clashes.length > 0) toast.warning(`Phiên này trùng giờ với: ${clashes.map((c) => c.title).join(', ')}`)
      },
    })
  }
  return <ProgramBrowser {...data} schedule={{ attendeeId, mine, onToggle, pending: toggle.isPending }} />
}

/** Attendee view (and the read-only list for staff, who have no personal schedule). */
export function AttendeeProgram() {
  const eventId = useSession((s) => s.eventId)
  const user = useSession((s) => s.user)
  const state = useProgramData(eventId)
  const attendeeId = user?.role === 'attendee' ? user.attendeeId : undefined
  return (
    <>
      <PageHeader title="Chương trình" description="Các phiên của sự kiện theo ngày và giờ." />
      <QueryGate state={state}>
        {(data) => (attendeeId ? <ScheduledProgram attendeeId={attendeeId} data={data} /> : <ProgramBrowser {...data} />)}
      </QueryGate>
    </>
  )
}
