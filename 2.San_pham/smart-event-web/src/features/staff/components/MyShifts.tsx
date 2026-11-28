import { CalendarOff, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatDate, formatTime } from '@/lib/domain/format'
import { useSession } from '@/stores/session'
import { useMyShiftsData } from '../hooks'
import { attendanceLabel, SHIFT_STATUS, shiftStatus, sortMyShifts } from '../lib'
import { IncidentDialog } from './IncidentDialog'

/** Staff view "Ca của tôi": own shifts (today first, then upcoming) and the incident report button. */
export function MyShifts({ staffId }: { staffId: string }) {
  const eventId = useSession((s) => s.eventId)
  const state = useMyShiftsData(eventId, staffId)
  const [reporting, setReporting] = useState(false)

  return (
    <QueryGate state={state}>
      {({ shifts, zones }) => {
        const now = new Date()
        return (
          <>
            <PageHeader
              title="Ca của tôi"
              description="Các ca làm của bạn trong sự kiện, ca hôm nay hiển thị trước."
              actions={
                <Button variant="outline" onClick={() => setReporting(true)} disabled={zones.length === 0}>
                  <TriangleAlert aria-hidden /> Báo sự cố
                </Button>
              }
            />
            {shifts.length === 0 ? (
              <EmptyState icon={CalendarOff} title="Bạn chưa có ca nào" description="Ban tổ chức chưa phân công ca cho bạn trong sự kiện này." />
            ) : (
              <ul aria-label="Danh sách ca của tôi" className="divide-y rounded-xl border bg-white">
                {sortMyShifts(shifts, now).map((shift) => (
                  <li key={shift.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                    <div className="min-w-0">
                      <p className="font-medium">{zones.find((z) => z.id === shift.zoneId)?.name ?? 'Khu vực chưa xác định'}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(shift.startAt)} · {formatTime(shift.startAt)} - {formatTime(shift.endAt)}
                        {shift.attendedAt && ` · Chấm công ${attendanceLabel(shift, now)}`}
                      </p>
                    </div>
                    <StatusBadge status={shiftStatus(shift, now)} map={SHIFT_STATUS} />
                  </li>
                ))}
              </ul>
            )}
            {reporting && <IncidentDialog eventId={eventId} zones={zones} onClose={() => setReporting(false)} />}
          </>
        )
      }}
    </QueryGate>
  )
}
