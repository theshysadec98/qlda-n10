import { describe, expect, it } from 'vitest'
import { dbSchema } from '@/domain'
import { budgetSummary } from '@/lib/domain/budget'
import { findSessionConflicts } from '@/lib/domain/program'
import { createRng } from '../rng'
import { buildSeed } from './index'

const NOW = new Date('2026-11-23T03:00:00.000Z')
const seed = buildSeed(NOW)
const forEvent = <T extends { eventId: string }>(rows: T[], eventId: string) =>
  rows.filter((r) => r.eventId === eventId)

describe('createRng', () => {
  it('is deterministic and stays in range', () => {
    const a = createRng(7)
    const b = createRng(7)
    expect([a.next(), a.next(), a.int(1, 5)]).toEqual([b.next(), b.next(), b.int(1, 5)])
    const r = createRng(1)
    for (let i = 0; i < 200; i++) {
      const n = r.int(3, 6)
      expect(n).toBeGreaterThanOrEqual(3)
      expect(n).toBeLessThanOrEqual(6)
    }
    expect(['x', 'y']).toContain(r.pick(['x', 'y']))
  })
})

describe('buildSeed', () => {
  it('is deterministic for a fixed now', () => {
    expect(buildSeed(NOW)).toEqual(buildSeed(NOW))
  })

  it('is schema-valid', () => {
    expect(() => dbSchema.parse(seed)).not.toThrow()
  })

  it('has referential integrity for tickets, orders and check-ins', () => {
    const attendees = new Set(seed.attendees.map((a) => a.id))
    const tickets = new Set(seed.tickets.map((t) => t.id))
    const orders = new Set(seed.orders.map((o) => o.id))
    expect(seed.tickets.every((t) => attendees.has(t.attendeeId) && orders.has(t.orderId))).toBe(true)
    expect(seed.checkIns.every((c) => tickets.has(c.ticketId))).toBe(true)
    const types = new Set(seed.ticketTypes.map((t) => t.id))
    expect(seed.tickets.every((t) => types.has(t.ticketTypeId))).toBe(true)
  })

  it('has no session conflicts and sold <= quota', () => {
    expect(findSessionConflicts(seed.sessions)).toEqual([])
    expect(seed.ticketTypes.every((t) => t.sold <= t.quota)).toBe(true)
  })

  it('has the three events with the expected statuses', () => {
    expect(seed.events.map((e) => [e.id, e.status])).toEqual([
      ['e1', 'ongoing'],
      ['e2', 'published'],
      ['e3', 'ended'],
    ])
    expect(seed.events[0]?.name).toBe('Vietnam Tech Summit 2026')
    expect(seed.events[0]?.capacity).toBe(1500)
  })

  it('fills e1 with the specified volumes', () => {
    expect(forEvent(seed.attendees, 'e1').length).toBeGreaterThanOrEqual(290)
    expect(forEvent(seed.ticketTypes, 'e1')).toHaveLength(8)
    expect(forEvent(seed.sessions, 'e1')).toHaveLength(20)
    expect(forEvent(seed.rooms, 'e1')).toHaveLength(5)
    expect(forEvent(seed.staff, 'e1')).toHaveLength(30)
    expect(forEvent(seed.vendorContracts, 'e1')).toHaveLength(10)
    expect(seed.vendors).toHaveLength(10)
    expect(forEvent(seed.zones, 'e1')).toHaveLength(6)
    expect(forEvent(seed.devices, 'e1')).toHaveLength(14)
    const tiers = forEvent(seed.sponsorships, 'e1').map((s) => s.tier)
    expect(tiers.filter((t) => t === 'diamond')).toHaveLength(1)
    expect(tiers.filter((t) => t === 'gold')).toHaveLength(2)
    expect(tiers.filter((t) => t === 'silver')).toHaveLength(3)
    const speakerIds = new Set(forEvent(seed.sessions, 'e1').flatMap((s) => s.speakerIds))
    expect(speakerIds.size).toBe(15)
  })

  it('has about 40% used e1 tickets, each with a check-in', () => {
    const e1 = forEvent(seed.tickets, 'e1')
    const used = e1.filter((t) => t.status === 'used')
    expect(used.length / e1.length).toBeGreaterThan(0.3)
    expect(used.length / e1.length).toBeLessThan(0.5)
    const checked = new Set(seed.checkIns.map((c) => c.ticketId))
    expect(used.every((t) => checked.has(t.id))).toBe(true)
    expect(e1.filter((t) => t.nfcUid).length).toBeGreaterThan(20)
  })

  it('has an e1 budget of about 2 billion VND with an over-budget item', () => {
    const s = budgetSummary(forEvent(seed.budgetItems, 'e1'), forEvent(seed.incomes, 'e1'))
    expect(s.planned).toBe(2_000_000_000)
    expect(s.overItems.length).toBeGreaterThanOrEqual(1)
  })

  it('has demo users, the demo ticket and the TECH20 code', () => {
    expect(seed.users.map((u) => u.role).sort()).toEqual(
      ['admin', 'attendee', 'organizer', 'sponsor', 'staff', 'vendor'],
    )
    const demo = seed.users.find((u) => u.role === 'attendee')
    const ticket = seed.tickets.find((t) => t.code === 'VTS-DEMO-01')
    expect(ticket).toMatchObject({ status: 'valid', attendeeId: demo?.attendeeId, eventId: 'e1' })
    const me = seed.attendees.find((a) => a.id === demo?.attendeeId)
    expect(me?.scheduleSessionIds).toHaveLength(2)
    expect(seed.discountCodes.find((d) => d.code === 'TECH20')).toMatchObject({ eventId: 'e1', percent: 20 })
    const linked = (key: 'vendorId' | 'sponsorId' | 'staffId') =>
      seed.users.find((u) => u[key] !== undefined)?.[key]
    expect(seed.vendors.some((v) => v.id === linked('vendorId'))).toBe(true)
    expect(seed.sponsors.some((s) => s.id === linked('sponsorId'))).toBe(true)
    expect(seed.staff.some((s) => s.id === linked('staffId'))).toBe(true)
  })

  it('has about 120 e3 feedback entries covering all topic keywords', () => {
    const fb = forEvent(seed.feedback, 'e3')
    expect(fb.length).toBeGreaterThanOrEqual(110)
    const text = fb.map((f) => f.comment).join(' ')
    for (const kw of ['âm thanh', 'xếp hàng', 'đồ ăn', 'diễn giả', 'wifi']) expect(text).toContain(kw)
  })

  it('resolves every foreign key', () => {
    const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id))
    const has = (set: Set<string>, values: string[]) => values.filter((v) => !set.has(v))
    const ref = {
      vendors: ids(seed.vendors), contracts: ids(seed.vendorContracts), sponsors: ids(seed.sponsors),
      sponsorships: ids(seed.sponsorships), staff: ids(seed.staff), zones: ids(seed.zones), rooms: ids(seed.rooms),
      speakers: ids(seed.speakers), devices: ids(seed.devices), attendees: ids(seed.attendees),
      sessions: ids(seed.sessions), events: ids(seed.events),
    }
    const dangling = [
      ...has(ref.vendors, seed.vendorContracts.map((c) => c.vendorId)),
      ...has(ref.contracts, seed.vendorDeliveries.map((d) => d.contractId)),
      ...has(ref.sponsors, seed.sponsorships.map((s) => s.sponsorId)),
      ...has(ref.sponsorships, seed.sponsorBenefits.map((b) => b.sponsorshipId)),
      ...has(ref.staff, seed.shifts.map((s) => s.staffId)),
      ...has(ref.zones, seed.shifts.map((s) => s.zoneId)),
      ...has(ref.rooms, seed.sessions.map((s) => s.roomId)),
      ...has(ref.speakers, seed.sessions.flatMap((s) => s.speakerIds)),
      ...has(ref.sessions, seed.attendees.flatMap((a) => a.scheduleSessionIds)),
      ...has(ref.sessions, seed.feedback.flatMap((f) => f.sessionRatings.map((r) => r.sessionId))),
      ...has(ref.zones, seed.devices.map((d) => d.zoneId)),
      ...has(ref.devices, seed.readings.map((r) => r.deviceId)),
      ...has(ref.zones, seed.readings.map((r) => r.zoneId)),
      ...has(ref.sponsors, seed.boothVisits.map((b) => b.sponsorId)),
      ...has(ref.attendees, seed.boothVisits.map((b) => b.attendeeId)),
      ...has(ref.attendees, seed.feedback.map((f) => f.attendeeId)),
      ...has(ref.staff, seed.checkIns.map((c) => c.staffId)),
      ...has(ref.attendees, seed.users.flatMap((u) => (u.attendeeId ? [u.attendeeId] : []))),
      ...has(ref.staff, seed.users.flatMap((u) => (u.staffId ? [u.staffId] : []))),
      ...has(ref.vendors, seed.users.flatMap((u) => (u.vendorId ? [u.vendorId] : []))),
      ...has(ref.sponsors, seed.users.flatMap((u) => (u.sponsorId ? [u.sponsorId] : []))),
      ...has(ref.events, seed.tickets.map((t) => t.eventId)),
    ]
    expect(dangling).toEqual([])
  })

  it('has unique ids in every collection', () => {
    for (const [name, rows] of Object.entries(seed)) {
      if (!Array.isArray(rows)) continue
      const keys = rows.map((r: { id?: string; deviceId?: string; at?: string }) => r.id ?? `${r.deviceId}@${r.at}`)
      expect({ name, dupes: keys.length - new Set(keys).size }).toEqual({ name, dupes: 0 })
    }
  })

  it('keeps TECH20 usable and the demo schedule overlap-free', () => {
    const code = seed.discountCodes.find((d) => d.code === 'TECH20')
    expect(code && code.used < code.usageLimit).toBe(true)
    const demo = seed.attendees.find((a) => a.id === 'att-demo')
    const mine = seed.sessions.filter((s) => demo?.scheduleSessionIds.includes(s.id))
    expect(mine).toHaveLength(2)
    const [a, b] = mine
    expect(Date.parse(a?.startAt ?? '') < Date.parse(b?.endAt ?? '') && Date.parse(b?.startAt ?? '') < Date.parse(a?.endAt ?? '')).toBe(false)
  })

  it('only lets attendees with a used ticket leave feedback', () => {
    const used = new Set(seed.tickets.filter((t) => t.status === 'used').map((t) => t.attendeeId))
    expect(seed.feedback.every((f) => used.has(f.attendeeId))).toBe(true)
  })

  it('keeps contract deliveries consistent with contract status', () => {
    const byId = new Map(seed.vendorContracts.map((c) => [c.id, c]))
    for (const d of seed.vendorDeliveries) {
      const status = byId.get(d.contractId)?.status
      const past = Date.parse(d.scheduledAt) <= NOW.getTime()
      if (status === 'completed') expect([past, d.status === 'delivered' || d.status === 'installed']).toEqual([true, true])
      if (status === 'draft') expect([past, d.status]).toEqual([false, 'scheduled'])
    }
  })

  it('places check-ins and device readings between event opening and now, with a current reading per device', () => {
    const open = Date.parse('2026-11-23T01:00:00.000Z') // 08:00 local on NOW's day
    for (const c of seed.checkIns.filter((x) => x.eventId === 'e1')) {
      expect(Date.parse(c.at)).toBeLessThanOrEqual(NOW.getTime())
      expect(Date.parse(c.at)).toBeGreaterThanOrEqual(open)
    }
    for (const d of seed.devices) {
      const latest = Math.max(...seed.readings.filter((r) => r.deviceId === d.id).map((r) => Date.parse(r.at)))
      expect(latest).toBe(Date.parse(d.lastSeen))
    }
    expect(seed.milestones.find((m) => m.eventId === 'e1' && m.title === 'Khai mạc sự kiện')?.done).toBe(true)
  })

  it('does not depend on time of day for its random stream', () => {
    const early = buildSeed(new Date('2026-11-22T20:00:00.000Z')) // 03:00 local, before opening
    expect(early.attendees).toEqual(buildSeed(new Date('2026-11-23T08:00:00.000Z')).attendees)
    for (const c of early.checkIns.filter((x) => x.eventId === 'e1')) {
      expect(Date.parse(c.at)).toBeLessThanOrEqual(Date.parse('2026-11-22T20:00:00.000Z'))
    }
  })

  it('staffs every e1 zone across the whole event day (07:00–22:00), on both days', () => {
    const zones = forEvent(seed.zones, 'e1')
    const e1Staff = new Set(forEvent(seed.staff, 'e1').map((s) => s.id))
    const shifts = seed.shifts.filter((s) => e1Staff.has(s.staffId))
    expect(new Set(seed.shifts.map((s) => s.id)).size).toBe(seed.shifts.length)
    // NOW's local day is 2026-11-23 (day 1); local = UTC+7.
    const local = (day: number, hour: number) => Date.parse(`2026-11-${23 + day}T00:00:00.000Z`) + (hour - 7) * 3_600_000
    for (const [day, hour] of [[0, 7], [0, 15], [0, 20], [0, 21.5], [1, 15], [1, 20]] as const) {
      const at = local(day, hour)
      const uncovered = zones.filter(
        (z) => !shifts.some((s) => s.zoneId === z.id && Date.parse(s.startAt) <= at && at < Date.parse(s.endAt)),
      )
      expect(uncovered.map((z) => z.name), `day ${day + 1} ${hour}:00`).toEqual([])
    }
    for (const { attendedAt } of shifts) {
      if (attendedAt) expect(Date.parse(attendedAt)).toBeLessThanOrEqual(NOW.getTime())
    }
  })

  it('builds fast', () => {
    const t0 = performance.now()
    buildSeed(NOW)
    expect(performance.now() - t0).toBeLessThan(200)
  })
})
