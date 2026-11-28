import type {
  Attendee, BudgetItem, CheckIn, Device, Order, PlanTask, Reading, Session, Ticket, User, VendorDelivery, Zone,
} from '@/domain'
import {
  deviceCounts, nearestDelivery, organizerStats, registrationsByDay, todayShifts, upcomingSessions, upcomingTasks,
  userName, zoneAlerts,
} from './lib'

const NOW = new Date('2026-12-10T10:00:00+07:00')

const attendee = (createdAt: string): Attendee => ({
  id: createdAt, eventId: 'e1', fullName: 'A', email: 'a@x.vn', phone: '', segment: 'standard',
  createdAt, interests: [], scheduleSessionIds: [],
})

describe('registrationsByDay', () => {
  it('returns 14 consecutive days ending today, zero-filled, ignoring older ones', () => {
    const days = registrationsByDay(
      [
        attendee('2026-12-10T08:00:00+07:00'),
        attendee('2026-12-10T09:00:00+07:00'),
        attendee('2026-12-01T09:00:00+07:00'),
        attendee('2026-11-26T09:00:00+07:00'),
        attendee('2026-11-27T00:30:00+07:00'),
      ],
      NOW,
    )
    expect(days).toHaveLength(14)
    expect(days[0]).toEqual({ day: '27/11', count: 1 })
    expect(days[13]).toEqual({ day: '10/12', count: 2 })
    expect(days.reduce((s, d) => s + d.count, 0)).toBe(4)
  })

  it('is all zeros without attendees', () => {
    expect(registrationsByDay([], NOW).every((d) => d.count === 0)).toBe(true)
  })
})

describe('zoneAlerts', () => {
  const zone = (id: string, capacity: number): Zone => ({ id, eventId: 'e1', name: id, capacity, x: 0, y: 0, w: 1, h: 1 })
  const reading = (zoneId: string, at: string, people: number): Reading => ({ deviceId: 'd', zoneId, at, people })

  it('keeps busy and over zones from the latest reading, most loaded first', () => {
    const alerts = zoneAlerts(
      [zone('A', 100), zone('B', 100), zone('C', 100), zone('D', 100)],
      [
        reading('A', '2026-12-10T09:00:00Z', 95),
        reading('A', '2026-12-10T08:00:00Z', 10),
        reading('B', '2026-12-10T09:00:00Z', 75),
        reading('C', '2026-12-10T09:00:00Z', 20),
      ],
    )
    expect(alerts.map((a) => [a.zone.id, a.level, Math.round(a.pct)])).toEqual([
      ['A', 'over', 95],
      ['B', 'busy', 75],
    ])
  })

  it('uses only the latest reading (a calm latest reading clears the alert)', () => {
    expect(zoneAlerts([zone('A', 100)], [reading('A', '2026-12-10T09:00:00Z', 95), reading('A', '2026-12-10T10:00:00Z', 5)])).toEqual([])
  })
})

describe('upcomingTasks', () => {
  const task = (id: string, dueAt: string, status: PlanTask['status']): PlanTask => ({
    id, eventId: 'e1', title: id, status, startAt: '2026-11-01T00:00:00Z', dueAt, priority: 'low',
  })

  it('skips done tasks, sorts by due date and limits', () => {
    const tasks = [
      task('late', '2026-12-30T00:00:00Z', 'todo'),
      task('done', '2026-12-01T00:00:00Z', 'done'),
      task('soon', '2026-12-05T00:00:00Z', 'doing'),
      task('mid', '2026-12-15T00:00:00Z', 'review'),
    ]
    expect(upcomingTasks(tasks, 2).map((t) => t.id)).toEqual(['soon', 'mid'])
  })
})

describe('organizerStats', () => {
  const ticket = (id: string, status: Ticket['status']): Ticket => ({ id, code: id, eventId: 'e1', ticketTypeId: 't', attendeeId: 'a', orderId: 'o', status })
  const order = (total: number, status: Order['status']): Order => ({ id: String(total), eventId: 'e1', attendeeId: 'a', items: [], total, status, createdAt: '2026-12-01T00:00:00Z' })
  const checkIn = (id: string): CheckIn => ({ id, ticketId: id, eventId: 'e1', method: 'qr', gate: 'G', staffId: 's', at: '2026-12-10T00:00:00Z' })
  const item = (planned: number, actual: number): BudgetItem => ({ id: String(planned), eventId: 'e1', category: 'venue', name: 'x', planned, actual })

  it('counts non-cancelled tickets as sold, paid orders as revenue and rounds percentages', () => {
    const stats = organizerStats({
      tickets: [ticket('1', 'valid'), ticket('2', 'used'), ticket('3', 'used'), ticket('4', 'cancelled')],
      orders: [order(1_000_000, 'paid'), order(500_000, 'refunded'), order(250_000, 'pending'), order(2_000_000, 'paid')],
      checkins: [checkIn('2'), checkIn('3')],
      budgetItems: [item(300, 100)],
      incomes: [],
    })
    expect(stats).toEqual({ sold: 3, revenue: 3_000_000, checkedIn: 2, checkInPct: 67, budgetUsedPct: 33 })
  })

  it('has no NaN for an event without data', () => {
    expect(organizerStats({ tickets: [], orders: [], checkins: [], budgetItems: [], incomes: [] })).toEqual({
      sold: 0, revenue: 0, checkedIn: 0, checkInPct: 0, budgetUsedPct: 0,
    })
  })
})

describe('todayShifts', () => {
  it('keeps only shifts starting on the given local day, earliest first', () => {
    const shift = (id: string, startAt: string) => ({ id, staffId: 's', zoneId: 'z', startAt, endAt: startAt })
    const result = todayShifts(
      [shift('pm', '2026-12-10T13:00:00+07:00'), shift('tomorrow', '2026-12-11T08:00:00+07:00'), shift('am', '2026-12-10T08:00:00+07:00')],
      NOW,
    )
    expect(result.map((s) => s.id)).toEqual(['am', 'pm'])
  })
})

describe('upcomingSessions', () => {
  const session = (id: string, startAt: string, endAt: string): Session => ({
    id, eventId: 'e1', roomId: 'r', title: id, track: 't', startAt, endAt, speakerIds: [],
  })
  const sessions = [
    session('past', '2026-12-10T08:00:00+07:00', '2026-12-10T09:00:00+07:00'),
    session('running', '2026-12-10T09:30:00+07:00', '2026-12-10T10:30:00+07:00'),
    session('later', '2026-12-11T09:00:00+07:00', '2026-12-11T10:00:00+07:00'),
    session('soon', '2026-12-10T14:00:00+07:00', '2026-12-10T15:00:00+07:00'),
    session('unscheduled', '2026-12-10T16:00:00+07:00', '2026-12-10T17:00:00+07:00'),
  ]

  it('keeps scheduled sessions that have not ended, earliest first, up to the limit', () => {
    const ids = ['past', 'running', 'later', 'soon']
    expect(upcomingSessions(sessions, ids, NOW, 10).map((s) => s.id)).toEqual(['running', 'soon', 'later'])
    expect(upcomingSessions(sessions, ids, NOW, 2).map((s) => s.id)).toEqual(['running', 'soon'])
  })

  it('is empty for an empty schedule', () => {
    expect(upcomingSessions(sessions, [], NOW, 5)).toEqual([])
  })
})

describe('nearestDelivery', () => {
  const delivery = (id: string, scheduledAt: string, status: VendorDelivery['status']): VendorDelivery => ({
    id, contractId: 'c', item: id, scheduledAt, status,
  })

  it('picks the earliest delivery that is not delivered or installed', () => {
    const result = nearestDelivery([
      delivery('done', '2026-12-01T00:00:00Z', 'delivered'),
      delivery('installed', '2026-12-02T00:00:00Z', 'installed'),
      delivery('later', '2026-12-20T00:00:00Z', 'scheduled'),
      delivery('next', '2026-12-12T00:00:00Z', 'in_transit'),
    ])
    expect(result?.id).toBe('next')
  })

  it('is undefined when nothing is pending', () => {
    expect(nearestDelivery([delivery('done', '2026-12-01T00:00:00Z', 'delivered')])).toBeUndefined()
    expect(nearestDelivery([])).toBeUndefined()
  })
})

describe('deviceCounts', () => {
  const device = (status: Device['status']): Device => ({
    id: status, eventId: 'e1', zoneId: 'z', kind: 'beacon', status, lastSeen: '2026-12-10T00:00:00Z',
  })

  it('counts per status with zeros for missing ones', () => {
    expect(deviceCounts([device('online'), device('online'), device('warning')])).toEqual({ online: 2, offline: 0, warning: 1 })
    expect(deviceCounts([])).toEqual({ online: 0, offline: 0, warning: 0 })
  })
})

describe('userName', () => {
  const users: User[] = [{ id: 'u1', name: 'Hà', email: 'h@x.vn', role: 'admin' }]

  it('resolves a name and falls back to the id', () => {
    expect(userName(users, 'u1')).toBe('Hà')
    expect(userName(users, 'u-gone')).toBe('u-gone')
  })
})
