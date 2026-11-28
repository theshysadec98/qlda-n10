import type { Shift, Staff, Zone } from '@/domain'
import { formatTime } from '@/lib/domain/format'
import { cn } from '@/lib/utils'
import { assignShiftLanes, barLayout, timelineWindow } from '../lib'

const LANE_HEIGHT = 2.5 // rem
const NAME_COLUMN = '8rem'

interface ShiftTimelineProps {
  /** Shifts of the shown day only. */
  shifts: Shift[]
  staff: Staff[]
  /** One row per zone of the event. */
  zones: Zone[]
}

/** Timeline of one day: a row per zone, hour axis on top, a bar per shift labelled with the staff name (attended bars are green). */
export function ShiftTimeline({ shifts, staff, zones }: ShiftTimelineProps) {
  const window = timelineWindow(shifts)
  if (!window) return null
  const lanes = assignShiftLanes(shifts)
  const nameOf = (id: string): string => staff.find((s) => s.id === id)?.fullName ?? 'Nhân sự đã xóa'
  return (
    <div role="region" aria-label="Timeline ca làm" className="overflow-x-auto rounded-lg border bg-white">
      <div className="min-w-[44rem]">
        <div className="flex border-b bg-slate-50 text-xs text-muted-foreground">
          <div style={{ width: NAME_COLUMN }} className="sticky left-0 z-20 shrink-0 border-r bg-slate-50 px-3 py-2 font-medium text-foreground">
            Khu vực
          </div>
          <div className="relative h-8 flex-1">
            {window.ticks.map((tick) => (
              <span key={tick.label} style={{ left: `${tick.left}%` }} className="absolute top-2 -translate-x-0 pl-1">
                {tick.label}
              </span>
            ))}
          </div>
        </div>
        {zones.map((zone) => {
          const zoneShifts = shifts.filter((s) => s.zoneId === zone.id)
          const laneCount = Math.max(1, ...zoneShifts.map((s) => lanes.get(s.id)?.lanes ?? 1))
          return (
            <div key={zone.id} className="flex border-b last:border-b-0">
              <div style={{ width: NAME_COLUMN }} className="sticky left-0 z-20 shrink-0 border-r bg-white px-3 py-2 text-sm font-medium">
                {zone.name}
              </div>
              <div className="relative flex-1" style={{ height: `${laneCount * LANE_HEIGHT + 0.5}rem` }}>
                {window.ticks.map((tick) => (
                  <span key={tick.label} aria-hidden style={{ left: `${tick.left}%` }} className="absolute inset-y-0 border-l border-slate-100" />
                ))}
                {zoneShifts.map((shift) => {
                  const { left, width } = barLayout(shift, window)
                  const { lane } = lanes.get(shift.id) ?? { lane: 0 }
                  const attended = shift.attendedAt !== undefined
                  return (
                    <div
                      key={shift.id}
                      data-shift-id={shift.id}
                      data-attended={attended}
                      title={`${nameOf(shift.staffId)}: ${formatTime(shift.startAt)} - ${formatTime(shift.endAt)}`}
                      style={{
                        left: `${left}%`,
                        width: `${width}%`,
                        top: `${lane * LANE_HEIGHT + 0.25}rem`,
                        height: `${LANE_HEIGHT - 0.25}rem`,
                      }}
                      className={cn(
                        'absolute z-10 overflow-hidden rounded-md border px-2 py-0.5 text-xs leading-tight',
                        attended ? 'border-emerald-300 bg-emerald-100 text-emerald-900' : 'border-indigo-200 bg-indigo-50 text-indigo-900',
                      )}
                    >
                      <span className="block truncate font-medium">{nameOf(shift.staffId)}</span>
                      <span className="block truncate opacity-75">
                        {formatTime(shift.startAt)} - {formatTime(shift.endAt)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
