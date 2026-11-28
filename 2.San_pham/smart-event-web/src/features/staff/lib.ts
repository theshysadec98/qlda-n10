import { format } from 'date-fns'
import { z } from 'zod'
import type { ShiftInput } from '@/api/types'
import type { Shift, Staff, StaffPosition } from '@/domain'
import { intervalsOverlap } from '@/lib/domain/interval'
import type { StatusMap } from '@/components/StatusBadge'

const DAY_MINUTES = 24 * 60

/** Vietnamese label and tone of every staff position. */
export const POSITION_STATUS: StatusMap<StaffPosition> = {
  checkin: { label: 'Check-in', tone: 'info' },
  usher: { label: 'Hướng dẫn', tone: 'neutral' },
  tech: { label: 'Kỹ thuật', tone: 'info' },
  security: { label: 'An ninh', tone: 'warning' },
  medic: { label: 'Y tế', tone: 'danger' },
  coordinator: { label: 'Điều phối', tone: 'success' },
}

export type StaffKind = 'volunteer' | 'employee'

export const KIND_STATUS: StatusMap<StaffKind> = {
  volunteer: { label: 'Tình nguyện viên', tone: 'warning' },
  employee: { label: 'Nhân viên', tone: 'neutral' },
}

export type ShiftStatus = 'upcoming' | 'ongoing' | 'done' | 'absent'

export const SHIFT_STATUS: StatusMap<ShiftStatus> = {
  upcoming: { label: 'Sắp tới', tone: 'info' },
  ongoing: { label: 'Đang diễn ra', tone: 'success' },
  done: { label: 'Đã xong', tone: 'neutral' },
  absent: { label: 'Vắng', tone: 'danger' },
}

const ms = (iso: string): number => Date.parse(iso)

/** Where a shift stands at `now`: a past shift is `done` when attended, `absent` otherwise. */
export function shiftStatus(shift: Shift, now: Date): ShiftStatus {
  const t = now.getTime()
  if (ms(shift.endAt) <= t) return shift.attendedAt ? 'done' : 'absent'
  return ms(shift.startAt) <= t ? 'ongoing' : 'upcoming'
}

/** Content of the "Chấm công" column: the check-in time, "Vắng" for a missed past shift, "—" otherwise. */
export function attendanceLabel(shift: Shift, now: Date): string {
  if (shift.attendedAt) return format(new Date(shift.attendedAt), 'HH:mm')
  return shiftStatus(shift, now) === 'absent' ? 'Vắng' : '—'
}

/** Attended shifts / shifts already over (0..1); `null` when none is over yet. */
export function attendanceRate(shifts: Shift[], now: Date): number | null {
  const past = shifts.filter((s) => ms(s.endAt) <= now.getTime())
  if (past.length === 0) return null
  return past.filter((s) => s.attendedAt).length / past.length
}

export interface StaffRow {
  staff: Staff
  shiftCount: number
  /** See {@link attendanceRate}. */
  rate: number | null
}

/** One table row per staff member with their shift count and attendance rate. */
export function staffRows(staff: Staff[], shifts: Shift[], now: Date): StaffRow[] {
  return staff.map((member) => {
    const own = shifts.filter((s) => s.staffId === member.id)
    return { staff: member, shiftCount: own.length, rate: attendanceRate(own, now) }
  })
}

/** Shifts of the given staff members only (the shifts API is not scoped by event). */
export function shiftsOfStaff(shifts: Shift[], staff: Staff[]): Shift[] {
  const ids = new Set(staff.map((s) => s.id))
  return shifts.filter((s) => ids.has(s.staffId))
}

/** Keeps rows of `position`; `null` keeps all. */
export function filterByPosition(rows: StaffRow[], position: StaffPosition | null): StaffRow[] {
  return position === null ? rows : rows.filter((r) => r.staff.position === position)
}

/** Local calendar day of an ISO string as `yyyy-MM-dd`. */
export function dayKey(iso: string): string {
  return format(new Date(iso), 'yyyy-MM-dd')
}

/** Distinct local days that have shifts (by start), ascending. */
export function shiftDays(shifts: Shift[]): string[] {
  return Array.from(new Set(shifts.map((s) => dayKey(s.startAt)))).sort()
}

const byStart = (a: Shift, b: Shift): number => ms(a.startAt) - ms(b.startAt) || ms(a.endAt) - ms(b.endAt)

/** Shifts starting on `day`, earliest first. */
export function shiftsOnDay(shifts: Shift[], day: string): Shift[] {
  return shifts.filter((s) => dayKey(s.startAt) === day).sort(byStart)
}

const minuteOfDay = (iso: string): number => {
  const d = new Date(iso)
  return d.getHours() * 60 + d.getMinutes()
}

/** End minute within the start day (a shift running past midnight is cut at 24:00). */
const endMinute = (s: Shift): number => (dayKey(s.endAt) === dayKey(s.startAt) ? minuteOfDay(s.endAt) : DAY_MINUTES)

const hourLabel = (minute: number): string => `${String(Math.floor(minute / 60)).padStart(2, '0')}:00`

/** Horizontal time axis of one day: whole hours around the shifts, with tick positions in percent. */
export interface TimelineWindow {
  startMinute: number
  endMinute: number
  ticks: { label: string; left: number }[]
}

/** Axis covering all `shifts` of one day, or `null` when there are none. */
export function timelineWindow(shifts: Shift[]): TimelineWindow | null {
  if (shifts.length === 0) return null
  const start = Math.floor(Math.min(...shifts.map((s) => minuteOfDay(s.startAt))) / 60) * 60
  const end = Math.max(start + 60, Math.ceil(Math.max(...shifts.map(endMinute)) / 60) * 60)
  const hours = (end - start) / 60
  return {
    startMinute: start,
    endMinute: end,
    ticks: Array.from({ length: hours }, (_, i) => ({ label: hourLabel(start + i * 60), left: (i / hours) * 100 })),
  }
}

/** Left offset and width of a shift bar, as percentages of the axis. */
export function barLayout(shift: Shift, window: TimelineWindow): { left: number; width: number } {
  const span = window.endMinute - window.startMinute
  const from = minuteOfDay(shift.startAt)
  return { left: ((from - window.startMinute) / span) * 100, width: ((endMinute(shift) - from) / span) * 100 }
}

/** Side-by-side position of a shift inside its zone row: lane index out of the lanes of its overlap cluster. */
export interface ShiftLane {
  lane: number
  lanes: number
}

/** Lanes for shifts overlapping in time within the same zone, so that they are stacked instead of drawn on top of each other. */
export function assignShiftLanes(shifts: Shift[]): Map<string, ShiftLane> {
  const result = new Map<string, ShiftLane>()
  const byZone = new Map<string, Shift[]>()
  for (const s of shifts) byZone.set(s.zoneId, [...(byZone.get(s.zoneId) ?? []), s])
  for (const zoneShifts of byZone.values()) {
    let cluster: { id: string; lane: number }[] = []
    let clusterEnd = -Infinity
    const laneEnds: number[] = []
    const flush = () => {
      for (const c of cluster) result.set(c.id, { lane: c.lane, lanes: laneEnds.length })
      cluster = []
      laneEnds.length = 0
    }
    for (const s of [...zoneShifts].sort(byStart)) {
      if (ms(s.startAt) >= clusterEnd) flush()
      let lane = laneEnds.findIndex((end) => end <= ms(s.startAt))
      if (lane < 0) lane = laneEnds.length
      laneEnds[lane] = ms(s.endAt)
      cluster.push({ id: s.id, lane })
      clusterEnd = Math.max(clusterEnd, ms(s.endAt))
    }
    flush()
  }
  return result
}

/** "Ca của tôi" order: today's shifts, then later days ascending, then earlier days newest first. */
export function sortMyShifts(shifts: Shift[], now: Date): Shift[] {
  const today = format(now, 'yyyy-MM-dd')
  const rank = (s: Shift): number => {
    const day = dayKey(s.startAt)
    return day === today ? 0 : day > today ? 1 : 2
  }
  return [...shifts].sort((a, b) => {
    const r = rank(a) - rank(b)
    if (r !== 0) return r
    return rank(a) === 2 ? byStart(b, a) : byStart(a, b)
  })
}

export const shiftFormSchema = z
  .object({
    staffId: z.string().min(1, 'Vui lòng chọn nhân sự'),
    zoneId: z.string().min(1, 'Vui lòng chọn khu vực'),
    startAt: z.string().min(1, 'Vui lòng chọn giờ bắt đầu'),
    endAt: z.string().min(1, 'Vui lòng chọn giờ kết thúc'),
  })
  .superRefine((v, ctx) => {
    const start = Date.parse(v.startAt)
    const end = Date.parse(v.endAt)
    if (v.startAt && Number.isNaN(start)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['startAt'], message: 'Giờ bắt đầu không hợp lệ' })
    if (v.endAt && Number.isNaN(end)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endAt'], message: 'Giờ kết thúc không hợp lệ' })
    if (end <= start) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endAt'], message: 'Giờ kết thúc phải sau giờ bắt đầu' })
  })
export type ShiftFormValues = z.infer<typeof shiftFormSchema>

/** Empty form with a 08:00–12:00 shift on `day` (`yyyy-MM-dd`). */
export function shiftFormValues(day: string, staffId = '', zoneId = ''): ShiftFormValues {
  return { staffId, zoneId, startAt: `${day}T08:00`, endAt: `${day}T12:00` }
}

/** Form values → API input (ISO dates). */
export function toShiftInput(values: ShiftFormValues): ShiftInput {
  return {
    staffId: values.staffId,
    zoneId: values.zoneId,
    startAt: new Date(values.startAt).toISOString(),
    endAt: new Date(values.endAt).toISOString(),
  }
}

/** Existing shifts of the same staff member that overlap the draft. */
export function overlappingShifts(draft: ShiftInput, shifts: Shift[]): Shift[] {
  return shifts.filter((s) => s.staffId === draft.staffId && intervalsOverlap(s, draft))
}

export const incidentFormSchema = z.object({
  zoneId: z.string().min(1, 'Vui lòng chọn khu vực'),
  description: z.string().trim().min(10, 'Mô tả tối thiểu 10 ký tự'),
})
export type IncidentFormValues = z.infer<typeof incidentFormSchema>
