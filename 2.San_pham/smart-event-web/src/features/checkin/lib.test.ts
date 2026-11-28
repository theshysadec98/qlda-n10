import type { CheckIn, Ticket } from '@/domain'
import { checkInStats, createCodeDebouncer, loadGate, nfcSampleTickets, recentCheckIns, saveGate, GATES } from './lib'

const ticket = (id: string, over: Partial<Ticket> = {}): Ticket => ({
  id, code: id.toUpperCase(), eventId: 'e1', ticketTypeId: 'tt', attendeeId: 'a', orderId: 'o', status: 'valid', ...over,
})
const ci = (id: string, ticketId: string, at: string): CheckIn => ({ id, ticketId, eventId: 'e1', method: 'qr', gate: 'Cổng A', staffId: 's', at })

describe('checkInStats', () => {
  it('counts used tickets against non-cancelled tickets and rounds the percentage', () => {
    const tickets = [ticket('a', { status: 'used' }), ticket('b'), ticket('c'), ticket('d', { status: 'cancelled' })]
    expect(checkInStats(tickets)).toEqual({ checkedIn: 1, total: 3, percent: 33 })
  })

  it('is 0 / 0 / 0% for an event without tickets', () => {
    expect(checkInStats([])).toEqual({ checkedIn: 0, total: 0, percent: 0 })
  })
})

describe('recentCheckIns', () => {
  it('returns the newest `limit` check-ins first and skips ones whose ticket is unknown', () => {
    const list = [ci('1', 'a', '2026-11-23T01:00:00Z'), ci('2', 'b', '2026-11-23T03:00:00Z'), ci('3', 'zz', '2026-11-23T04:00:00Z'), ci('4', 'a', '2026-11-23T02:00:00Z')]
    const rows = recentCheckIns(list, [ticket('a'), ticket('b')], 2)
    expect(rows.map((r) => r.checkIn.id)).toEqual(['2', '4'])
    expect(rows[0]?.ticket.id).toBe('b')
  })
})

describe('nfcSampleTickets', () => {
  it('keeps only tickets with a tag, valid ones first', () => {
    const tickets = [ticket('a', { nfcUid: 'N1', status: 'used' }), ticket('b'), ticket('c', { nfcUid: 'N3' })]
    expect(nfcSampleTickets(tickets).map((t) => t.id)).toEqual(['c', 'a'])
  })
})

describe('createCodeDebouncer', () => {
  it('rejects the same code inside the window but accepts it later or when different', () => {
    let now = 1000
    const accept = createCodeDebouncer(2000, () => now)
    expect(accept('A')).toBe(true)
    now = 2500
    expect(accept('A')).toBe(false)
    expect(accept('B')).toBe(true)
    now = 4600
    expect(accept('B')).toBe(true)
  })
})

describe('gate storage', () => {
  beforeEach(() => localStorage.clear())

  it('defaults to the first gate and remembers a saved one', () => {
    expect(loadGate()).toBe(GATES[0])
    saveGate('Cổng VIP')
    expect(loadGate()).toBe('Cổng VIP')
  })

  it('ignores an unknown stored value', () => {
    localStorage.setItem('smartevent.checkin.gate', 'Cổng Z')
    expect(loadGate()).toBe(GATES[0])
  })

  it('does not throw when storage fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    expect(loadGate()).toBe(GATES[0])
    expect(() => saveGate('Cổng B')).not.toThrow()
    vi.restoreAllMocks()
  })
})
