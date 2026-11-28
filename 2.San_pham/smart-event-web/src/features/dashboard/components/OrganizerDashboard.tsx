import { Banknote, CircleDollarSign, ScanLine, Ticket } from 'lucide-react'
import { StatCard } from '@/components/StatCard'
import { formatVnd } from '@/lib/domain/format'
import { useSession } from '@/stores/session'
import { useOrganizerDashboard } from '../hooks'
import { organizerStats, registrationsByDay, upcomingTasks, zoneAlerts } from '../lib'
import { QueryGate } from '@/components/QueryGate'
import { RegistrationChart } from './RegistrationChart'
import { Section } from './Section'
import { UpcomingTasks } from './UpcomingTasks'
import { ZoneAlerts } from './ZoneAlerts'

const TASK_LIMIT = 5

/** Event overview for the organizer: KPIs, registrations, crowd alerts and upcoming plan tasks. */
export function OrganizerDashboard() {
  const eventId = useSession((s) => s.eventId)
  const state = useOrganizerDashboard(eventId)
  return (
    <QueryGate state={state}>
      {(d) => {
        const stats = organizerStats(d)
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Vé đã bán" value={stats.sold} icon={Ticket} />
              <StatCard label="Doanh thu" value={formatVnd(stats.revenue)} icon={Banknote} hint="Đơn hàng đã thanh toán" />
              <StatCard
                label="Đã check-in"
                value={`${stats.checkedIn}/${stats.sold}`}
                icon={ScanLine}
                hint={`${stats.checkInPct}% số vé · cập nhật trực tiếp`}
              />
              <StatCard label="Ngân sách đã dùng" value={`${stats.budgetUsedPct}%`} icon={CircleDollarSign} hint="So với kế hoạch" />
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
              <Section title="Đăng ký 14 ngày gần nhất" className="lg:col-span-2">
                <RegistrationChart days={registrationsByDay(d.attendees, new Date())} />
              </Section>
              <Section title="Cảnh báo khu vực">
                <ZoneAlerts alerts={zoneAlerts(d.zones, d.readings)} />
              </Section>
            </div>
            <Section title="Công việc sắp đến hạn">
              <UpcomingTasks tasks={upcomingTasks(d.tasks, TASK_LIMIT)} />
            </Section>
          </div>
        )
      }}
    </QueryGate>
  )
}
