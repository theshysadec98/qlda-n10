import { addDays, differenceInCalendarDays, format, startOfDay } from 'date-fns'
import type { ForecastPoint } from '@/simulators/ai'
import type { Attendee, CheckIn, Feedback, Order, Ticket, TicketType } from '@/domain'

export interface RegistrationPoint {
  /** dd/MM label. */
  day: string
  count: number
}

/**
 * Registrations (attendee `createdAt`) per local day from the first registration until `now`'s day
 * (or the last registration if it is later), zero-filled. Empty without attendees.
 */
export function registrationsByDay(attendees: readonly Attendee[], now: Date): RegistrationPoint[] {
  const days = attendees.map((a) => startOfDay(new Date(a.createdAt)).getTime()).filter((t) => !Number.isNaN(t))
  if (days.length === 0) return []
  const first = new Date(Math.min(...days))
  const last = new Date(Math.max(...days, startOfDay(now).getTime()))
  const counts = new Map<string, number>()
  for (const t of days) {
    const key = format(t, 'yyyy-MM-dd')
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return Array.from({ length: differenceInCalendarDays(last, first) + 1 }, (_, i) => {
    const date = addDays(first, i)
    return { day: format(date, 'dd/MM'), count: counts.get(format(date, 'yyyy-MM-dd')) ?? 0 }
  })
}

export const FUNNEL_STEPS = ['registered', 'purchased', 'checkedIn', 'reviewed'] as const
export type FunnelKey = (typeof FUNNEL_STEPS)[number]

const FUNNEL_LABEL: Record<FunnelKey, string> = {
  registered: 'Đăng ký',
  purchased: 'Mua vé',
  checkedIn: 'Check-in',
  reviewed: 'Đã check-in & đánh giá',
}

export interface FunnelStep {
  key: FunnelKey
  label: string
  /** Distinct attendees that reached this step (and every step before it). */
  count: number
  /** Share of the previous step, rounded; 100 for a non-empty first step and 0 when the previous step is empty. */
  conversion: number
}

export interface FunnelInput {
  attendees: readonly Attendee[]
  orders: readonly Order[]
  tickets: readonly Ticket[]
  checkins: readonly CheckIn[]
  feedback: readonly Feedback[]
}

/**
 * Registration → purchase (≥1 ticket of a paid order) → check-in → feedback. Each step counts distinct
 * attendees who also passed the previous step, so counts never grow along the funnel.
 */
export function funnelSteps({ attendees, orders, tickets, checkins, feedback }: FunnelInput): FunnelStep[] {
  const registered = new Set(attendees.map((a) => a.id))
  const paid = new Set(orders.filter((o) => o.status === 'paid').map((o) => o.id))
  const purchasedIds = new Set(tickets.filter((t) => paid.has(t.orderId)).map((t) => t.attendeeId))
  const ownerOf = new Map(tickets.map((t) => [t.id, t.attendeeId]))
  const checkedInIds = new Set(checkins.flatMap((c) => ownerOf.get(c.ticketId) ?? []))
  const reviewedIds = new Set(feedback.map((f) => f.attendeeId))

  const sets: Record<FunnelKey, Set<string>> = { registered, purchased: purchasedIds, checkedIn: checkedInIds, reviewed: reviewedIds }
  let reached = registered
  let previous = 0
  return FUNNEL_STEPS.map((key, index) => {
    reached = index === 0 ? registered : new Set([...sets[key]].filter((id) => reached.has(id)))
    const count = reached.size
    const conversion = index === 0 ? (count === 0 ? 0 : 100) : previous === 0 ? 0 : Math.round((count / previous) * 100)
    previous = count
    return { key, label: FUNNEL_LABEL[key], count, conversion }
  })
}

export interface TicketRevenue {
  ticketTypeId: string
  name: string
  revenue: number
}

/**
 * Net revenue (after discount codes) of paid orders per ticket type. An order's total is shared between its items in
 * proportion to qty × unit price, the last item taking the rounding remainder so per-type sums equal the order totals.
 * Every type is listed; unknown ids fall back to the id.
 */
export function revenueByTicketType(orders: readonly Order[], types: readonly TicketType[]): TicketRevenue[] {
  const revenue = new Map(types.map((t) => [t.id, 0]))
  for (const order of orders) {
    if (order.status !== 'paid') continue
    const gross = order.items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0)
    let allocated = 0
    order.items.forEach((item, index) => {
      const isLast = index === order.items.length - 1
      const net = isLast ? order.total - allocated : gross === 0 ? 0 : Math.round((order.total * item.qty * item.unitPrice) / gross)
      allocated += net
      revenue.set(item.ticketTypeId, (revenue.get(item.ticketTypeId) ?? 0) + net)
    })
  }
  const names = new Map(types.map((t) => [t.id, t.name]))
  return [...revenue].map(([ticketTypeId, total]) => ({ ticketTypeId, name: names.get(ticketTypeId) ?? ticketTypeId, revenue: total }))
}

export interface CheckInHour {
  hour: number
  label: string
  count: number
}

/** Check-ins per local hour of day: always 24 buckets (00h–23h); invalid timestamps are skipped. */
export function checkInsByHour(checkins: readonly CheckIn[]): CheckInHour[] {
  const buckets = Array.from({ length: 24 }, (_, hour): CheckInHour => ({ hour, label: `${String(hour).padStart(2, '0')}h`, count: 0 }))
  for (const { at } of checkins) {
    const bucket = buckets[new Date(at).getHours()]
    if (bucket) bucket.count += 1
  }
  return buckets
}

export interface ForecastRow {
  /** dd/MM label. */
  day: string
  predicted: number
  /** Cumulative registrations so far; absent for future days. */
  actual?: number
}

/** Forecast points (`yyyy-MM-dd`) with dd/MM labels for the chart axis. */
export function forecastRows(points: readonly ForecastPoint[]): ForecastRow[] {
  return points.map(({ date, predicted, actual }) => ({
    day: format(new Date(`${date}T00:00:00`), 'dd/MM'),
    predicted,
    ...(actual === undefined ? {} : { actual }),
  }))
}
