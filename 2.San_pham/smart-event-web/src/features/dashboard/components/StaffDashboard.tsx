import { CalendarOff, ScanLine } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatTime } from '@/lib/domain/format'
import { MODULE_META } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { useStaffDashboard } from '../hooks'
import { todayShifts } from '../lib'
import { QueryGate } from '@/components/QueryGate'
import { MissingProfile } from '@/components/MissingProfile'
import { Section } from './Section'

/** Today's shifts for the signed-in staff member and a shortcut to check-in. */
export function StaffDashboard() {
  const staffId = useSession((s) => s.user?.staffId)
  if (!staffId) return <MissingProfile what="hồ sơ nhân sự" />
  return <StaffShifts staffId={staffId} />
}

function StaffShifts({ staffId }: { staffId: string }) {
  const eventId = useSession((s) => s.eventId)
  const state = useStaffDashboard(eventId, staffId)
  return (
    <QueryGate state={state}>
      {({ shifts, zones }) => {
        const today = todayShifts(shifts, new Date())
        return (
          <div className="space-y-6">
            <Button asChild size="lg" className="h-16 w-full text-lg">
              <Link to={MODULE_META.checkin.path}>
                <ScanLine className="size-6" aria-hidden /> Mở màn hình check-in
              </Link>
            </Button>
            <Section title="Ca làm hôm nay">
              {today.length === 0 ? (
                <EmptyState icon={CalendarOff} title="Hôm nay không có ca làm" description="Bạn chưa được phân ca trong ngày hôm nay." />
              ) : (
                <ul className="divide-y">
                  {today.map((shift) => (
                    <li key={shift.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="font-medium">{zones.find((z) => z.id === shift.zoneId)?.name ?? 'Khu vực chưa xác định'}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatTime(shift.startAt)} – {formatTime(shift.endAt)}
                        </p>
                      </div>
                      {shift.attendedAt ? (
                        <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                          Đã chấm công {formatTime(shift.attendedAt)}
                        </Badge>
                      ) : (
                        <Badge variant="outline">Chưa chấm công</Badge>
                      )}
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
