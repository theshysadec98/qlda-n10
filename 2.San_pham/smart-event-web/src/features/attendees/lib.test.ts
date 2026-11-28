import type { Attendee, CheckIn, Order, Ticket } from '@/domain'
import { CSV_BOM, parseCsv } from '@/lib/csv'
import {
  attendeeDetail, attendeesToCsv, attendeeTicketStatus, buildRows, filterRows, parseAttendeeCsv,
} from './lib'

const attendee = (over: Partial<Attendee> = {}): Attendee => ({
  id: 'a1', eventId: 'e1', fullName: 'Lê Hoàng Anh', email: 'anh@example.com', phone: '0901', company: 'ACME',
  segment: 'standard', createdAt: '2026-11-20T03:00:00.000Z', interests: [], scheduleSessionIds: [], ...over,
})
const ticket = (over: Partial<Ticket> = {}): Ticket => ({
  id: 't1', code: 'VTS-0001', eventId: 'e1', ticketTypeId: 'tt1', attendeeId: 'a1', orderId: 'o1', status: 'valid', ...over,
})

describe('attendee rows', () => {
  it('derives the ticket status: used > valid > cancelled > none', () => {
    expect(attendeeTicketStatus([])).toBe('none')
    expect(attendeeTicketStatus([ticket({ status: 'cancelled' })])).toBe('cancelled')
    expect(attendeeTicketStatus([ticket({ status: 'cancelled' }), ticket({ status: 'valid' })])).toBe('valid')
    expect(attendeeTicketStatus([ticket({ status: 'valid' }), ticket({ status: 'used' })])).toBe('used')
  })

  it('joins tickets and filters by segment and ticket status', () => {
    const rows = buildRows(
      [attendee(), attendee({ id: 'a2', segment: 'vip' }), attendee({ id: 'a3', segment: 'vip' })],
      [ticket(), ticket({ id: 't2', attendeeId: 'a2', status: 'used' })],
    )
    expect(rows.map((r) => r.ticketStatus)).toEqual(['valid', 'used', 'none'])
    expect(filterRows(rows, { segment: 'vip', ticket: 'all' }).map((r) => r.id)).toEqual(['a2', 'a3'])
    expect(filterRows(rows, { segment: 'all', ticket: 'none' }).map((r) => r.id)).toEqual(['a3'])
    expect(filterRows(rows, { segment: 'vip', ticket: 'used' }).map((r) => r.id)).toEqual(['a2'])
    expect(filterRows(rows, { segment: 'all', ticket: 'all' })).toHaveLength(3)
  })

  it('exports one CSV row per attendee with a header', () => {
    const rows = buildRows([attendee({ fullName: 'Nguyễn, "Văn" X', company: undefined })], [ticket()])
    const parsed = parseCsv(attendeesToCsv(rows))
    expect(parsed[0]).toEqual(['Họ tên', 'Email', 'Số điện thoại', 'Công ty', 'Phân khúc', 'Trạng thái vé', 'Ngày tạo'])
    expect(parsed[1]).toEqual(['Nguyễn, "Văn" X', 'anh@example.com', '0901', '', 'Tiêu chuẩn', 'Hợp lệ', '20/11/2026'])
  })
})

describe('parseAttendeeCsv', () => {
  const header = 'fullName,email,phone,company,segment'

  it('validates rows, defaults the segment and reports bad rows separately', () => {
    const preview = parseAttendeeCsv(
      [header, 'An,an@example.com,0901,ACME,vip', 'Bình,binh@example.com,,,', ',thieu@example.com,,,', 'Chi,khong-email,,,', 'Dung,dung@example.com,,,nope'].join('\r\n'),
    )
    expect(preview.headerError).toBeUndefined()
    expect(preview.valid).toEqual([
      { fullName: 'An', email: 'an@example.com', phone: '0901', company: 'ACME', segment: 'vip' },
      { fullName: 'Bình', email: 'binh@example.com', phone: '', company: undefined, segment: 'standard' },
    ])
    expect(preview.rows.map((r) => [r.line, r.errors])).toEqual([
      [2, []], [3, []], [4, ['Thiếu họ tên']], [5, ['Email không hợp lệ']], [6, ['Phân khúc không hợp lệ']],
    ])
  })

  it('accepts Vietnamese headers and segment labels (round trip of the export), BOM included', () => {
    const csv = `${CSV_BOM}Họ tên,Email,Số điện thoại,Công ty,Phân khúc,Trạng thái vé,Ngày tạo\r\nAn,an@example.com,0901,,Sinh viên,Hợp lệ,20/11/2026`
    const preview = parseAttendeeCsv(csv)
    expect(preview.valid).toEqual([{ fullName: 'An', email: 'an@example.com', phone: '0901', company: undefined, segment: 'student' }])
  })

  it('reports a missing required column or an empty file', () => {
    expect(parseAttendeeCsv('name,phone\nAn,0901').headerError).toMatch(/Họ tên.*Email/)
    expect(parseAttendeeCsv('').headerError).toBe('Tệp trống')
    expect(parseAttendeeCsv(`${header}\r\n`)).toMatchObject({ rows: [], valid: [] })
  })
})

describe('attendeeDetail', () => {
  it('keeps only this attendee\x27s tickets, orders and the check-ins of those tickets', () => {
    const order = (id: string, attendeeId: string): Order => ({ id, eventId: 'e1', attendeeId, items: [], total: 0, status: 'paid', createdAt: '2026-11-20T03:00:00.000Z' })
    const checkIn = (id: string, ticketId: string): CheckIn => ({ id, ticketId, eventId: 'e1', method: 'qr', gate: 'A', staffId: 's1', at: '2026-11-23T01:00:00.000Z' })
    const detail = attendeeDetail('a1', {
      tickets: [ticket(), ticket({ id: 't2', attendeeId: 'a2' })],
      orders: [order('o1', 'a1'), order('o2', 'a2')],
      checkins: [checkIn('c1', 't1'), checkIn('c2', 't2')],
    })
    expect(detail.tickets.map((t) => t.id)).toEqual(['t1'])
    expect(detail.orders.map((o) => o.id)).toEqual(['o1'])
    expect(detail.checkIns.map((c) => c.id)).toEqual(['c1'])
  })
})
