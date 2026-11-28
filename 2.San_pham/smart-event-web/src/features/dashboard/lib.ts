import { addDays, format, isSameDay, startOfDay } from 'date-fns'
import type {
  Attendee, BudgetItem, CheckIn, Device, DeviceStatus, Income, Order, PlanTask, Reading, Session, Shift, Ticket, User,
  VendorDelivery, Zone,
} from '@/domain'
import { budgetSummary } from '@/lib/domain/budget'
import { checkInRate } from '@/lib/domain/checkin'
import { latestPeopleByZone, zoneLoad, type ZoneLoadLevel } from '@/lib/domain/iot'

/** Length of the registration chart window. */
export const CHART_DAYS = 14

export interface RegistrationDay {
  /** dd/MM label. */
  day: string
  count: number
}

/** Registrations (attendee `createdAt`) per local day for the last 14 days ending on `now`'s day, zero-filled. */
export function registrationsByDay(attendees: readonly Attendee[], now: Date): RegistrationDay[] {
  const first = addDays(startOfDay(now), -(CHART_DAYS - 1))
  const counts = new Map<string, number>()
  for (const { createdAt } of attendees) {
    const key = format(new Date(createdAt), 'yyyy-MM-dd')
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return Array.from({ length: CHART_DAYS }, (_, i) => {
    const date = addDays(first, i)
    return { day: format(date, 'dd/MM'), count: counts.get(format(date, 'yyyy-MM-dd')) ?? 0 }
  })
}

export interface ZoneAlert {
  zone: Zone
  people: number
  pct: number
  level: Exclude<ZoneLoadLevel, 'normal'>
}

/** Zones whose latest reading is `busy` or `over`, most loaded first. */
export function zoneAlerts(zones: readonly Zone[], readings: readonly Reading[]): ZoneAlert[] {
  const latest = latestPeopleByZone(readings)
  const alerts: ZoneAlert[] = []
  for (const zone of zones) {
    const people = latest.get(zone.id)
    if (people === undefined) continue
    const { pct, level } = zoneLoad(people, zone.capacity)
    if (level !== 'normal') alerts.push({ zone, people, pct, level })
  }
  return alerts.sort((a, b) => b.pct - a.pct)
}

/** Open (not done) plan tasks, soonest due first. */
export function upcomingTasks(tasks: readonly PlanTask[], limit: number): PlanTask[] {
  return tasks
    .filter((t) => t.status !== 'done')
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))
    .slice(0, limit)
}

export interface OrganizerStatsInput {
  tickets: readonly Ticket[]
  orders: readonly Order[]
  checkins: readonly CheckIn[]
  budgetItems: BudgetItem[]
  incomes: Income[]
}

export interface OrganizerStats {
  /** Tickets not cancelled. */
  sold: number
  /** Sum of paid orders, VND. */
  revenue: number
  checkedIn: number
  /** Rounded percent of sold tickets checked in. */
  checkInPct: number
  /** Rounded percent of the planned budget already spent. */
  budgetUsedPct: number
}

/** KPI figures of the organizer dashboard; every ratio is 0 (not NaN) for an empty event. */
export function organizerStats({ tickets, orders, checkins, budgetItems, incomes }: OrganizerStatsInput): OrganizerStats {
  const sold = tickets.filter((t) => t.status !== 'cancelled').length
  return {
    sold,
    revenue: orders.filter((o) => o.status === 'paid').reduce((sum, o) => sum + o.total, 0),
    checkedIn: checkins.length,
    checkInPct: Math.round(checkInRate(checkins.length, sold)),
    budgetUsedPct: Math.round(budgetSummary(budgetItems, incomes).usedPct),
  }
}

/** Sessions in the personal schedule that have not ended by `now`, earliest first (at most `limit`). */
export function upcomingSessions(
  sessions: readonly Session[],
  scheduleIds: readonly string[],
  now: Date,
  limit: number,
): Session[] {
  const scheduled = new Set(scheduleIds)
  return sessions
    .filter((s) => scheduled.has(s.id) && Date.parse(s.endAt) > now.getTime())
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))
    .slice(0, limit)
}

/** The delivery still to be made (scheduled or in transit) that is scheduled first. */
export function nearestDelivery(deliveries: readonly VendorDelivery[]): VendorDelivery | undefined {
  return deliveries
    .filter((d) => d.status === 'scheduled' || d.status === 'in_transit')
    .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt))[0]
}

/** Number of devices per status (every status present, 0 when none). */
export function deviceCounts(devices: readonly Device[]): Record<DeviceStatus, number> {
  const counts: Record<DeviceStatus, number> = { online: 0, offline: 0, warning: 0 }
  for (const { status } of devices) counts[status] += 1
  return counts
}

/** Display name of a user id; falls back to the id itself when the user is unknown. */
export function userName(users: readonly User[], userId: string): string {
  return users.find((u) => u.id === userId)?.name ?? userId
}

/** Shifts starting on `now`'s local day, earliest first. */
export function todayShifts(shifts: readonly Shift[], now: Date): Shift[] {
  return shifts
    .filter((s) => isSameDay(new Date(s.startAt), now))
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))
}
