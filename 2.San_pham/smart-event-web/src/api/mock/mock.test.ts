import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dbSchema } from '@/domain'
import { buildSeed } from '@/mocks/seed'
import { mockApi as api } from './index'
import { DB_KEY, loadDb, resetDb, saveDb, subscribe } from './store'

beforeEach(() => {
  localStorage.clear()
  resetDb()
})

describe('store', () => {
  it('seeds when storage is empty', () => {
    localStorage.clear()
    expect(dbSchema.safeParse(loadDb()).success).toBe(true)
    expect(localStorage.getItem(DB_KEY)).not.toBeNull()
  })

  it('reseeds on corrupt JSON', () => {
    localStorage.setItem(DB_KEY, '{bad')
    const db = loadDb()
    expect(dbSchema.safeParse(db).success).toBe(true)
    expect(db.tickets.some((t) => t.code === 'VTS-DEMO-01')).toBe(true)
  })

  it('reseeds on wrong schemaVersion', () => {
    localStorage.setItem(DB_KEY, JSON.stringify({ ...loadDb(), schemaVersion: 0 }))
    expect(loadDb().schemaVersion).toBe(1)
  })

  it('reseeds when the stored db was seeded on another day, keeps one seeded today', () => {
    const today = loadDb()
    today.users[0]!.name = 'Đã sửa trong ngày'
    localStorage.setItem(DB_KEY, JSON.stringify(today))
    expect(loadDb().users[0]?.name).toBe('Đã sửa trong ngày')

    const yesterday = buildSeed(new Date(Date.now() - 86_400_000))
    yesterday.users[0]!.name = 'Dữ liệu hôm qua'
    localStorage.setItem(DB_KEY, JSON.stringify(yesterday))
    const fresh = loadDb()
    expect(fresh.users[0]?.name).not.toBe('Dữ liệu hôm qua')
    expect(fresh.seededOn).toBe(buildSeed().seededOn)
  })

  it('reseeds on schema-invalid data', () => {
    localStorage.setItem(DB_KEY, JSON.stringify({ schemaVersion: 1, users: 'x' }))
    expect(dbSchema.safeParse(loadDb()).success).toBe(true)
  })

  it('resetDb restores the demo ticket to valid', async () => {
    await api.checkins.checkIn({ code: 'VTS-DEMO-01', eventId: 'e1', method: 'qr', gate: 'Cổng A', staffId: 'st-e1-01' })
    const db = resetDb()
    expect(db.tickets.find((t) => t.code === 'VTS-DEMO-01')?.status).toBe('valid')
  })

  it('subscribe notifies after save and can unsubscribe', () => {
    let calls = 0
    const off = subscribe(() => calls++)
    saveDb(loadDb())
    off()
    saveDb(loadDb())
    expect(calls).toBe(1)
  })

  it('a throwing subscriber does not break saveDb or later subscribers', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    let calls = 0
    const offBad = subscribe(() => {
      throw new Error('boom')
    })
    const offGood = subscribe(() => calls++)
    expect(() => saveDb(loadDb())).not.toThrow()
    expect(calls).toBe(1)
    expect(error).toHaveBeenCalledTimes(1)
    offBad()
    offGood()
    error.mockRestore()
  })
})

describe('checkins', () => {
  const input = { code: 'VTS-DEMO-01', eventId: 'e1', method: 'qr', gate: 'Cổng A', staffId: 'st-e1-01' } as const

  it('checks in a valid ticket once, then reports already_used', async () => {
    const before = (await api.checkins.list({ eventId: 'e1' })).length
    const first = await api.checkins.checkIn(input)
    expect(first.ok).toBe(true)
    expect(first.checkIn?.ticketId).toBe('tk-demo')
    expect((await api.tickets.get('tk-demo')).status).toBe('used')
    expect((await api.checkins.list({ eventId: 'e1' })).length).toBe(before + 1)

    const second = await api.checkins.checkIn(input)
    expect(second).toMatchObject({ ok: false, reason: 'already_used' })
    expect((await api.checkins.list({ eventId: 'e1' })).length).toBe(before + 1)
  })

  it('resolves (not rejects) for unknown codes', async () => {
    await expect(api.checkins.checkIn({ ...input, code: 'NOPE' })).resolves.toMatchObject({ ok: false, reason: 'not_found' })
  })
})

describe('orders.purchase', () => {
  it('applies a 20% discount, bumps sold/used, issues valid tickets and income', async () => {
    const type = (await api.tickets.ticketTypes({ eventId: 'e1' })).find((t) => t.id === 'tt-e1-std')!
    const code = (await api.tickets.discountCodes({ eventId: 'e1' })).find((d) => d.code === 'TECH20')!
    const incomes = (await api.budget.incomes({ eventId: 'e1' })).length

    const { order, tickets } = await api.orders.purchase({
      eventId: 'e1', attendeeId: 'att-demo', items: [{ ticketTypeId: 'tt-e1-std', qty: 2 }], discountCode: 'tech20',
    })
    expect(order.total).toBe(Math.round(type.price * 2 * 0.8))
    expect(order.status).toBe('paid')
    expect(tickets).toHaveLength(2)
    expect(tickets.every((t) => t.status === 'valid' && /^VTS-\d{4}$/.test(t.code))).toBe(true)
    expect(new Set(tickets.map((t) => t.code)).size).toBe(2)

    const after = (await api.tickets.ticketTypes({ eventId: 'e1' })).find((t) => t.id === 'tt-e1-std')!
    expect(after.sold).toBe(type.sold + 2)
    const afterCode = (await api.tickets.discountCodes({ eventId: 'e1' })).find((d) => d.code === 'TECH20')!
    expect(afterCode.used).toBe(code.used + 1)
    expect((await api.budget.incomes({ eventId: 'e1' })).length).toBe(incomes + 1)
  })

  it('rejects when quota is exceeded, leaving data untouched', async () => {
    const type = (await api.tickets.ticketTypes({ eventId: 'e1' })).find((t) => t.id === 'tt-e1-vip')!
    const orders = (await api.orders.list({ eventId: 'e1' })).length
    await expect(
      api.orders.purchase({ eventId: 'e1', attendeeId: 'att-demo', items: [{ ticketTypeId: 'tt-e1-vip', qty: type.quota - type.sold + 1 }] }),
    ).rejects.toThrow('Hết vé')
    expect((await api.orders.list({ eventId: 'e1' })).length).toBe(orders)
  })

  it('enforces the sales window with Vietnamese errors and leaves data untouched', async () => {
    const db = loadDb()
    const std = db.ticketTypes.find((t) => t.id === 'tt-e1-std')!
    const before = (await api.orders.list({ eventId: 'e1' })).length
    const buy = () => api.orders.purchase({ eventId: 'e1', attendeeId: 'att-demo', items: [{ ticketTypeId: 'tt-e1-std', qty: 1 }] })
    std.salesStart = new Date(Date.now() + 3_600_000).toISOString()
    await expect(buy()).rejects.toThrow('Chưa mở bán')
    std.salesStart = new Date(Date.now() - 7_200_000).toISOString()
    std.salesEnd = new Date(Date.now() - 3_600_000).toISOString()
    await expect(buy()).rejects.toThrow('Đã đóng bán')
    expect((await api.orders.list({ eventId: 'e1' })).length).toBe(before)
  })

  it('rejects an invalid discount code', async () => {
    await expect(
      api.orders.purchase({ eventId: 'e1', attendeeId: 'att-demo', items: [{ ticketTypeId: 'tt-e1-std', qty: 1 }], discountCode: 'XXX' }),
    ).rejects.toThrow('Mã giảm giá không hợp lệ')
  })
})

describe('mutations', () => {
  it('append an audit log and persist', async () => {
    const before = (await api.audit.list({})).length
    await api.tasks.updateStatus((await api.tasks.list({ eventId: 'e1' }))[0]!.id, 'done', 'u-organizer')
    const logs = await api.audit.list({})
    expect(logs.length).toBe(before + 1)
    expect(logs.some((l) => l.userId === 'u-organizer')).toBe(true)
    expect(loadDb().auditLogs.length).toBe(before + 1)
  })

  it('list returns copies, not shared references', async () => {
    const a = await api.events.list({})
    a[0]!.name = 'mutated'
    expect((await api.events.list({}))[0]!.name).not.toBe('mutated')
  })

  it('get rejects with a Vietnamese not-found message', async () => {
    await expect(api.events.get('nope')).rejects.toThrow('Không tìm thấy')
  })

  it('events.create produces an empty event', async () => {
    const ev = await api.events.create({ name: 'Sự kiện mới', venue: 'HN', startAt: '2027-01-01T01:00:00.000Z', endAt: '2027-01-02T01:00:00.000Z', capacity: 100 })
    expect(ev.status).toBe('draft')
    expect(await api.tickets.list({ eventId: ev.id })).toEqual([])
  })

  it('attendees.toggleSchedule adds then removes a session', async () => {
    const sessionId = (await api.program.list({ eventId: 'e1' }))[0]!.id
    const had = (await api.attendees.get('att-demo')).scheduleSessionIds.includes(sessionId)
    const a = await api.attendees.toggleSchedule('att-demo', sessionId)
    expect(a.scheduleSessionIds.includes(sessionId)).toBe(!had)
    const b = await api.attendees.toggleSchedule('att-demo', sessionId)
    expect(b.scheduleSessionIds.includes(sessionId)).toBe(had)
  })

  it('feedback.submit, budget.upsertItem, vendors.updateDelivery, sponsors.updateStage', async () => {
    const fb = await api.feedback.submit({ eventId: 'e1', attendeeId: 'att-demo', nps: 9, rating: 5, comment: 'Tốt', sessionRatings: [] })
    expect((await api.feedback.get(fb.id)).nps).toBe(9)

    const item = await api.budget.upsertItem({ eventId: 'e1', category: 'av', name: 'Đèn', planned: 1000, actual: 0 })
    const edited = await api.budget.upsertItem({ ...item, actual: 500 })
    expect(edited.id).toBe(item.id)
    expect((await api.budget.list({ eventId: 'e1' })).filter((b) => b.id === item.id)).toHaveLength(1)

    const d = (await api.vendors.deliveries({}))[0]!
    expect((await api.vendors.updateDelivery(d.id, 'installed')).status).toBe('installed')

    const s = (await api.sponsors.sponsorships({}))[0]!
    expect((await api.sponsors.updateStage(s.id, 'paid')).stage).toBe('paid')

    const benefit = (await api.sponsors.benefits({ sponsorshipId: s.id }))[0]!
    expect((await api.sponsors.toggleBenefit(benefit.id, !benefit.done, 'u-organizer')).done).toBe(!benefit.done)
    expect((await api.sponsors.benefits({ sponsorshipId: s.id })).find((b) => b.id === benefit.id)?.done).toBe(!benefit.done)
    await expect(api.sponsors.toggleBenefit('nope', true)).rejects.toThrow('Không tìm thấy quyền lợi')
  })
})

describe('role-scoping filters', () => {
  it('vendorId limits vendors, contracts and deliveries', async () => {
    const vendors = await api.vendors.list({ vendorId: 'v-01' })
    expect(vendors.map((v) => v.id)).toEqual(['v-01'])
    const all = await api.vendors.contracts({})
    const contracts = await api.vendors.contracts({ vendorId: 'v-01' })
    expect(contracts.length).toBeGreaterThan(0)
    expect(contracts.length).toBeLessThan(all.length)
    expect(contracts.every((c) => c.vendorId === 'v-01')).toBe(true)
    const ids = new Set(contracts.map((c) => c.id))
    const deliveries = await api.vendors.deliveries({ vendorId: 'v-01' })
    expect(deliveries.length).toBeGreaterThan(0)
    expect(deliveries.every((d) => ids.has(d.contractId))).toBe(true)
    expect(deliveries.length).toBeLessThan((await api.vendors.deliveries({})).length)
  })

  it('sponsorId limits sponsors, sponsorships, benefits and booth visits', async () => {
    expect((await api.sponsors.list({ sponsorId: 'spn-01' })).map((s) => s.id)).toEqual(['spn-01'])
    const sponsorships = await api.sponsors.sponsorships({ sponsorId: 'spn-01' })
    expect(sponsorships.length).toBeGreaterThan(0)
    expect(sponsorships.every((s) => s.sponsorId === 'spn-01')).toBe(true)
    const ids = new Set(sponsorships.map((s) => s.id))
    const benefits = await api.sponsors.benefits({ sponsorId: 'spn-01' })
    expect(benefits.length).toBeGreaterThan(0)
    expect(benefits.every((b) => ids.has(b.sponsorshipId))).toBe(true)
    expect(benefits.length).toBeLessThan((await api.sponsors.benefits({})).length)
    const visits = await api.sponsors.boothVisits({ sponsorId: 'spn-01' })
    expect(visits.every((v) => v.sponsorId === 'spn-01')).toBe(true)
    expect(visits.length).toBeLessThan((await api.sponsors.boothVisits({})).length)
  })

  it('attendeeId limits tickets, orders and feedback', async () => {
    const tickets = await api.tickets.list({ attendeeId: 'att-demo' })
    expect(tickets.length).toBeGreaterThan(0)
    expect(tickets.every((t) => t.attendeeId === 'att-demo')).toBe(true)
    const orders = await api.orders.list({ attendeeId: 'att-demo' })
    expect(orders.length).toBeGreaterThan(0)
    expect(orders.every((o) => o.attendeeId === 'att-demo')).toBe(true)
    const fb = await api.feedback.submit({ eventId: 'e1', attendeeId: 'att-demo', nps: 8, rating: 4, comment: 'Ổn', sessionRatings: [] })
    const mine = await api.feedback.list({ attendeeId: 'att-demo' })
    expect(mine.map((f) => f.id)).toContain(fb.id)
    expect(mine.every((f) => f.attendeeId === 'att-demo')).toBe(true)
  })

  it('staffId limits check-ins and shifts', async () => {
    await api.checkins.checkIn({ code: 'VTS-DEMO-01', eventId: 'e1', method: 'qr', gate: 'Cổng A', staffId: 'st-e1-01' })
    const mine = await api.checkins.list({ staffId: 'st-e1-01' })
    expect(mine.length).toBeGreaterThan(0)
    expect(mine.every((c) => c.staffId === 'st-e1-01')).toBe(true)
    expect(mine.length).toBeLessThan((await api.checkins.list({})).length)
    const shifts = await api.staff.shifts({ staffId: 'st-e1-01' })
    expect(shifts.length).toBeGreaterThan(0)
    expect(shifts.every((s) => s.staffId === 'st-e1-01')).toBe(true)
  })
})

describe('staff mutations', () => {
  const day = (h: number) => new Date(2030, 0, 5, h).toISOString()

  it('assignShift stores the shift, returns it and writes an audit log', async () => {
    const before = (await api.staff.shifts({ staffId: 'st-e1-01' })).length
    const shift = await api.staff.assignShift({ staffId: 'st-e1-01', zoneId: (await api.iot.zones({ eventId: 'e1' }))[0]!.id, startAt: day(8), endAt: day(12) }, 'u-organizer')
    expect(shift.id).toBeTruthy()
    expect(shift.attendedAt).toBeUndefined()
    expect((await api.staff.shifts({ staffId: 'st-e1-01' })).map((s) => s.id)).toContain(shift.id)
    expect((await api.staff.shifts({ staffId: 'st-e1-01' })).length).toBe(before + 1)
    expect((await api.audit.list({ userId: 'u-organizer', limit: 1 }))[0]?.target).toBe(shift.id)
  })

  it('assignShift rejects unknown staff or zone and a non-positive range', async () => {
    const zoneId = (await api.iot.zones({ eventId: 'e1' }))[0]!.id
    await expect(api.staff.assignShift({ staffId: 'nope', zoneId, startAt: day(8), endAt: day(9) })).rejects.toThrow('Không tìm thấy nhân sự')
    await expect(api.staff.assignShift({ staffId: 'st-e1-01', zoneId: 'nope', startAt: day(8), endAt: day(9) })).rejects.toThrow('Không tìm thấy khu vực')
    await expect(api.staff.assignShift({ staffId: 'st-e1-01', zoneId, startAt: day(9), endAt: day(9) })).rejects.toThrow('Giờ kết thúc phải sau giờ bắt đầu')
  })

  it('reportIncident writes an incident.report audit log by the actor', async () => {
    const zoneId = (await api.iot.zones({ eventId: 'e1' }))[0]!.id
    const log = await api.staff.reportIncident({ eventId: 'e1', zoneId, description: 'Cửa cổng A bị kẹt' }, 'u-staff')
    expect(log).toMatchObject({ userId: 'u-staff', action: 'incident.report' })
    expect(log.target).toContain(zoneId)
    expect(log.target).toContain('Cửa cổng A bị kẹt')
    expect((await api.audit.list({ userId: 'u-staff', limit: 1 }))[0]?.id).toBe(log.id)
  })

  it('reportIncident rejects a zone of another event', async () => {
    await expect(api.staff.reportIncident({ eventId: 'e2', zoneId: (await api.iot.zones({ eventId: 'e1' }))[0]!.id, description: 'x' }, 'u-staff')).rejects.toThrow('Không tìm thấy khu vực')
  })
})

describe('ai', () => {
  it('delegates to the simulators over the current db', async () => {
    expect((await api.ai.forecastAttendance('e1')).length).toBeGreaterThan(0)
    expect((await api.ai.summarizeFeedback('e3')).topics.length).toBeGreaterThanOrEqual(3)
    expect((await api.ai.recommendSessions('att-demo', 2)).length).toBeLessThanOrEqual(2)
    expect(await api.ai.chat('e1', 'doanh thu')).toContain('₫')
    expect(Array.isArray(await api.ai.suggestStaffing('e1'))).toBe(true)
  })

  it('rejects for unknown ids with a Vietnamese message', async () => {
    await expect(api.ai.chat('nope', 'doanh thu')).rejects.toThrow('Không tìm thấy')
  })
})

describe('attendees.importMany', () => {
  it('creates attendees with new ids, defaults and an audit log', async () => {
    const before = (await api.attendees.list({ eventId: 'e1' })).length
    const auditBefore = (await api.audit.list({})).length
    const created = await api.attendees.importMany(
      'e1',
      [
        { fullName: 'Nguyễn Import Một', email: 'mot@example.com', phone: '0900000001', company: 'ACME', segment: 'vip' },
        { fullName: 'Nguyễn Import Hai', email: 'hai@example.com' },
      ],
      'u-organizer',
    )
    expect(created).toHaveLength(2)
    expect(new Set(created.map((a) => a.id)).size).toBe(2)
    expect(created[0]).toMatchObject({ eventId: 'e1', segment: 'vip', company: 'ACME', scheduleSessionIds: [] })
    expect(created[1]).toMatchObject({ phone: '', segment: 'standard' })
    expect(created[1]?.company).toBeUndefined()
    const all = await api.attendees.list({ eventId: 'e1' })
    expect(all).toHaveLength(before + 2)
    expect(all.map((a) => a.id)).toEqual(expect.arrayContaining(created.map((a) => a.id)))
    const logs = await api.audit.list({})
    expect(logs).toHaveLength(auditBefore + 1)
    expect(logs[0]).toMatchObject({ userId: 'u-organizer', action: 'Nhập người tham dự' })
  })

  it('rejects an invalid row without adding anyone', async () => {
    const before = (await api.attendees.list({ eventId: 'e1' })).length
    await expect(
      api.attendees.importMany('e1', [{ fullName: 'Ok', email: 'ok@example.com' }, { fullName: 'Lỗi', email: 'khong-hop-le' }]),
    ).rejects.toThrow('Dòng 2')
    await expect(api.attendees.importMany('nope', [{ fullName: 'A', email: 'a@example.com' }])).rejects.toThrow('Không tìm thấy')
    expect(await api.attendees.list({ eventId: 'e1' })).toHaveLength(before)
  })
})
