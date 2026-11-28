import { QueryGate } from '@/components/QueryGate'
import { useSession } from '@/stores/session'
import { useAnalyticsData } from '../hooks'
import { checkInsByHour, funnelSteps, registrationsByDay, revenueByTicketType } from '../lib'
import { ChatAssistant } from './ChatAssistant'
import { CheckInHoursChart } from './CheckInHoursChart'
import { ForecastChart } from './ForecastChart'
import { FunnelChart } from './FunnelChart'
import { RegistrationsChart } from './RegistrationsChart'
import { RevenueChart } from './RevenueChart'
import { StaffingSuggestions } from './StaffingSuggestions'

/** Full analytics for organizers and admins: charts, AI forecast, staffing suggestions and the assistant. */
export function OrganizerAnalytics() {
  const eventId = useSession((s) => s.eventId)
  const state = useAnalyticsData(eventId)
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <QueryGate state={state}>
        {({ attendees, tickets, ticketTypes, orders, checkins, feedback }) => (
          <>
            <RegistrationsChart points={registrationsByDay(attendees, new Date())} />
            <FunnelChart steps={funnelSteps({ attendees, orders, tickets, checkins, feedback })} />
            <RevenueChart rows={revenueByTicketType(orders, ticketTypes)} />
            <CheckInHoursChart hours={checkInsByHour(checkins)} />
          </>
        )}
      </QueryGate>
      <ForecastChart />
      <StaffingSuggestions />
      <ChatAssistant />
    </div>
  )
}
