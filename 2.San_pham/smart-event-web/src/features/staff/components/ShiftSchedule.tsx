import { CalendarX } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Shift, Staff, Zone } from '@/domain'
import { formatDate } from '@/lib/domain/format'
import { shiftDays, shiftsOnDay } from '../lib'
import { ShiftTable } from './ShiftTable'
import { ShiftTimeline } from './ShiftTimeline'

interface ShiftScheduleProps {
  shifts: Shift[]
  staff: Staff[]
  zones: Zone[]
  /** Selected day (`yyyy-MM-dd`), one of the days that have shifts. */
  day: string
  onDayChange: (day: string) => void
  now: Date
}

/** "Lịch ca": day tabs, the zone timeline and the shift table of that day. */
export function ShiftSchedule({ shifts, staff, zones, day, onDayChange, now }: ShiftScheduleProps) {
  if (shifts.length === 0) {
    return <EmptyState icon={CalendarX} title="Chưa có ca nào" description="Dùng nút Phân công ca để xếp nhân sự vào khu vực." />
  }
  const days = shiftDays(shifts)
  const dayShifts = shiftsOnDay(shifts, day)
  return (
    <div className="space-y-4">
      {days.length > 1 && (
        <Tabs value={day} onValueChange={onDayChange}>
          <TabsList className="h-auto flex-wrap">
            {days.map((d) => (
              <TabsTrigger key={d} value={d}>{formatDate(`${d}T12:00:00`)}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
      <ShiftTimeline shifts={dayShifts} staff={staff} zones={zones} />
      <ShiftTable shifts={dayShifts} staff={staff} zones={zones} now={now} />
    </div>
  )
}
