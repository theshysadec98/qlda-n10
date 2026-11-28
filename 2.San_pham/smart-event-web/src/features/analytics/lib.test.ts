import { describe, expect, it } from 'vitest'
import type { Attendee, CheckIn, Feedback, Order, Ticket, TicketType } from '@/domain'
import { checkInsByHour, forecastRows, funnelSteps, registrationsByDay, revenueByTicketType, type FunnelInput } from './lib'

const at = (day: string, hhmm = '10:00') => new Date(`${day}T${hhmm}:00`).toISOString()
const attendee = (id: string, createdAt: string) => ({ id, createdAt }) as Attendee
const ticket = (id: string, attendeeId: string, orderId: string) => ({ id, attendeeId, orderId }) as Ticket
const order = (id: string, status: Order['status'], items: Order['items'] = [], total = 0) => ({ id, status, items, total }) as Order
const checkIn = (ticketId: string, time: string) => ({ ticketId, at: time }) as CheckIn
const feedback = (attendeeId: string) => ({ attendeeId }) as Feedback
const type = (id: string, name: string) => ({ id, name }) as TicketType

describe('registrationsByDay', () => {
  it('zero-fills every day from the first registration to today', () => {
    const rows = registrationsByDay([attendee('a', at('2026-11-20')), attendee('b', at('2026-11-20', '15:00')), attendee('c', at('2026-11-22'))], new Date('2026-11-23T09:00:00'))
    expect(rows.map((r) => [r.day, r.count])).toEqual([['20/11', 2], ['21/11', 0], ['22/11', 1], ['23/11', 0]])
  })

  it('is empty without attendees and still shows a registration dated after today', () => {
    expect(registrationsByDay([], new Date())).toEqual([])
    expect(registrationsByDay([attendee('a', at('2026-11-25'))], new Date('2026-11-23T09:00:00')).map((r) => r.count)).toEqual([1])
  })
})

describe('funnelSteps', () => {
  const input: FunnelInput = {
    attendees: [attendee('a1', at('2026-11-01')), attendee('a2', at('2026-11-01')), attendee('a3', at('2026-11-01')), attendee('a4', at('2026-11-01'))],
    orders: [order('o1', 'paid'), order('o2', 'paid'), order('o3', 'pending')],
    tickets: [ticket('t1', 'a1', 'o1'), ticket('t2', 'a2', 'o2'), ticket('t3', 'a3', 'o3')],
    checkins: [checkIn('t1', at('2026-11-20'))],
    feedback: [feedback('a1'), feedback('a1')],
  }

  it('counts distinct attendees per step with rounded step conversion', () => {
    expect(funnelSteps(input).map((s) => [s.key, s.count, s.conversion])).toEqual([
      ['registered', 4, 100], ['purchased', 2, 50], ['checkedIn', 1, 50], ['reviewed', 1, 100],
    ])
  })

  it('uses 0 conversion when the prior step is empty', () => {
    const steps = funnelSteps({ ...input, orders: [], checkins: [] })
    expect(steps.map((s) => [s.count, s.conversion])).toEqual([[4, 100], [0, 0], [0, 0], [0, 0]])
    expect(funnelSteps({ attendees: [], orders: [], tickets: [], checkins: [], feedback: [] }).map((s) => s.conversion)).toEqual([0, 0, 0, 0])
  })

  it('only counts later steps for attendees that passed the earlier ones', () => {
    const steps = funnelSteps({ ...input, feedback: [feedback('a4')] })
    expect(steps[3]?.count).toBe(0)
  })
})

describe('revenueByTicketType', () => {
  it('splits the discounted total of paid orders over ticket types, ignoring unpaid orders', () => {
    const rows = revenueByTicketType(
      [
        order('o1', 'paid', [{ ticketTypeId: 'vip', qty: 2, unitPrice: 1000 }, { ticketTypeId: 'std', qty: 1, unitPrice: 300 }], 2070),
        order('o2', 'pending', [{ ticketTypeId: 'std', qty: 5, unitPrice: 300 }], 1500),
        order('o3', 'paid', [{ ticketTypeId: 'std', qty: 1, unitPrice: 300 }], 300),
      ],
      [type('std', 'Standard'), type('vip', 'VIP'), type('free', 'Free')],
    )
    expect(rows).toEqual([{ ticketTypeId: 'std', name: 'Standard', revenue: 570 }, { ticketTypeId: 'vip', name: 'VIP', revenue: 1800 }, { ticketTypeId: 'free', name: 'Free', revenue: 0 }])
  })
})

describe('checkInsByHour', () => {
  it('always has 24 buckets and counts by local hour', () => {
    const rows = checkInsByHour([checkIn('a', at('2026-11-20', '08:10')), checkIn('b', at('2026-11-20', '08:50')), checkIn('c', at('2026-11-20', '17:00')), checkIn('d', 'bad')])
    expect(rows).toHaveLength(24)
    expect(rows[8]).toEqual({ hour: 8, label: '08h', count: 2 })
    expect(rows[17]?.count).toBe(1)
    expect(rows.reduce((s, r) => s + r.count, 0)).toBe(3)
  })
})

describe('forecastRows', () => {
  it('labels days as dd/MM and keeps actual only where present', () => {
    expect(forecastRows([{ date: '2026-11-20', predicted: 8, actual: 10 }, { date: '2026-11-21', predicted: 12 }])).toEqual([
      { day: '20/11', predicted: 8, actual: 10 },
      { day: '21/11', predicted: 12 },
    ])
    expect(forecastRows([])).toEqual([])
  })
})
