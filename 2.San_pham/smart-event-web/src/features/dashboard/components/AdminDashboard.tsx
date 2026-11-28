import { TriangleAlert, Wifi, WifiOff } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { StatCard } from '@/components/StatCard'
import { formatDateTime } from '@/lib/domain/format'
import { useSession } from '@/stores/session'
import { useAdminDashboard } from '../hooks'
import { deviceCounts, userName } from '../lib'
import { QueryGate } from '@/components/QueryGate'
import { Section } from './Section'

/** Device health of the selected event and the latest audit log entries. */
export function AdminDashboard() {
  const eventId = useSession((s) => s.eventId)
  const state = useAdminDashboard(eventId)
  return (
    <QueryGate state={state}>
      {({ devices, audit, users }) => {
        const counts = deviceCounts(devices)
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Thiết bị trực tuyến" value={counts.online} icon={Wifi} hint={<SimulatedBadge />} />
              <StatCard label="Thiết bị ngoại tuyến" value={counts.offline} icon={WifiOff} />
              <StatCard label="Thiết bị cảnh báo" value={counts.warning} icon={TriangleAlert} />
            </div>
            <Section title="Nhật ký hệ thống gần đây">
              {audit.length === 0 ? (
                <EmptyState title="Chưa có nhật ký" description="Các thao tác của người dùng sẽ được ghi lại tại đây." />
              ) : (
                <ul className="divide-y">
                  {audit.map((log) => (
                    <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                      <span>
                        <span className="font-medium">{userName(users, log.userId)}</span> · {log.action}
                      </span>
                      <span className="text-muted-foreground">{formatDateTime(log.at)}</span>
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
