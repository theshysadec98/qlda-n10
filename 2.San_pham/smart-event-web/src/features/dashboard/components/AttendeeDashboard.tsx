import { CalendarX, TicketX } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { StatusBadge } from '@/components/StatusBadge'
import { formatDateTime } from '@/lib/domain/format'
import { useSession } from '@/stores/session'
import { useAttendeeDashboard } from '../hooks'
import { upcomingSessions } from '../lib'
import { TICKET_STATUS } from '../statusMaps'
import { QueryGate } from '@/components/QueryGate'
import { MissingProfile } from '@/components/MissingProfile'
import { Section } from './Section'

const SESSION_LIMIT = 5

/** Tickets, upcoming sessions and AI recommendations of the signed-in attendee. */
export function AttendeeDashboard() {
  const attendeeId = useSession((s) => s.user?.attendeeId)
  if (!attendeeId) return <MissingProfile what="hồ sơ người tham dự" />
  return <AttendeeOverview attendeeId={attendeeId} />
}

function AttendeeOverview({ attendeeId }: { attendeeId: string }) {
  const eventId = useSession((s) => s.eventId)
  const state = useAttendeeDashboard(eventId, attendeeId)
  return (
    <QueryGate state={state}>
      {({ tickets, ticketTypes, attendee, sessions, recommendations }) => {
        const upcoming = upcomingSessions(sessions, attendee.scheduleSessionIds, new Date(), SESSION_LIMIT)
        return (
          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Vé của tôi" className="lg:col-span-2">
              {tickets.length === 0 ? (
                <EmptyState icon={TicketX} title="Bạn chưa có vé" description="Vé của bạn cho sự kiện này sẽ hiển thị tại đây." />
              ) : (
                <ul className="divide-y">
                  {tickets.map((ticket) => (
                    <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="font-mono text-base font-semibold">{ticket.code}</p>
                        <p className="text-sm text-muted-foreground">
                          {ticketTypes.find((t) => t.id === ticket.ticketTypeId)?.name ?? 'Vé'}
                        </p>
                      </div>
                      <StatusBadge status={ticket.status} map={TICKET_STATUS} />
                    </li>
                  ))}
                </ul>
              )}
            </Section>
            <Section title="Phiên sắp tới trong lịch của tôi">
              {upcoming.length === 0 ? (
                <EmptyState icon={CalendarX} title="Lịch cá nhân trống" description="Chưa có phiên sắp tới nào trong lịch của bạn." />
              ) : (
                <ul className="divide-y">
                  {upcoming.map((session) => (
                    <li key={session.id} className="py-2 text-sm">
                      <p className="font-medium">{session.title}</p>
                      <p className="text-muted-foreground">{formatDateTime(session.startAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
            <Section title="Gợi ý dành cho bạn" aside={<SimulatedBadge />}>
              {recommendations.length === 0 ? (
                <EmptyState title="Chưa có gợi ý" description="Hãy cập nhật sở thích để nhận gợi ý phiên phù hợp." />
              ) : (
                <ul className="divide-y">
                  {recommendations.map(({ session, reason }) => (
                    <li key={session.id} className="py-2 text-sm">
                      <p className="font-medium">{session.title}</p>
                      <p className="text-muted-foreground">
                        {formatDateTime(session.startAt)} · {reason}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        )
      }}
    </QueryGate>
  )
}
