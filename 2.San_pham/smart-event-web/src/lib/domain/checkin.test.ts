import { describe, expect, it } from 'vitest'
import type { Ticket } from '@/domain'
import { CHECKIN_REASON_LABEL, checkInRate, validateCheckIn } from './checkin'

function ticket(over: Partial<Ticket> = {}): Ticket {
  return {
    id: 't1',
    code: 'VTS-0001',
    eventId: 'e1',
    ticketTypeId: 'tt1',
    attendeeId: 'a1',
    orderId: 'o1',
    status: 'valid',
    ...over,
  }
}

const db = (...tickets: Ticket[]) => ({ tickets })

describe('validateCheckIn', () => {
  it('accepts a valid ticket ignoring case and surrounding spaces', () => {
    const t = ticket()
    expect(validateCheckIn('  vts-0001 ', 'e1', db(t))).toEqual({ ok: true, ticket: t })
  })

  it('rejects a used ticket', () => {
    const t = ticket({ status: 'used' })
    expect(validateCheckIn('VTS-0001', 'e1', db(t))).toEqual({ ok: false, reason: 'already_used', ticket: t })
  })

  it('rejects a ticket of another event', () => {
    const t = ticket({ eventId: 'e2' })
    expect(validateCheckIn('VTS-0001', 'e1', db(t))).toEqual({ ok: false, reason: 'wrong_event', ticket: t })
  })

  it('rejects empty input', () => {
    expect(validateCheckIn('   ', 'e1', db(ticket()))).toEqual({ ok: false, reason: 'empty' })
    expect(validateCheckIn('', 'e1', db(ticket()))).toEqual({ ok: false, reason: 'empty' })
  })

  it('rejects unknown codes', () => {
    expect(validateCheckIn('https://abc', 'e1', db(ticket()))).toEqual({ ok: false, reason: 'not_found' })
  })

  it('rejects a cancelled ticket', () => {
    const t = ticket({ status: 'cancelled' })
    expect(validateCheckIn('VTS-0001', 'e1', db(t))).toEqual({ ok: false, reason: 'cancelled', ticket: t })
  })

  it('checks wrong_event before cancelled', () => {
    const t = ticket({ eventId: 'e2', status: 'cancelled' })
    expect(validateCheckIn('VTS-0001', 'e1', db(t))).toMatchObject({ reason: 'wrong_event' })
  })
})

describe('CHECKIN_REASON_LABEL', () => {
  it('has a Vietnamese label per reason', () => {
    expect(CHECKIN_REASON_LABEL.already_used).toBe('Vé đã được check-in')
    expect(CHECKIN_REASON_LABEL.empty).toBe('Chưa nhập mã vé')
    expect(CHECKIN_REASON_LABEL.not_found).toBe('Không tìm thấy vé')
    expect(CHECKIN_REASON_LABEL.wrong_event).toBe('Vé không thuộc sự kiện này')
    expect(CHECKIN_REASON_LABEL.cancelled).toBe('Vé đã bị hủy')
  })
})

describe('checkInRate', () => {
  it('returns 0 when total is 0', () => expect(checkInRate(0, 0)).toBe(0))
  it('returns a percentage', () => expect(checkInRate(150, 300)).toBe(50))
})
