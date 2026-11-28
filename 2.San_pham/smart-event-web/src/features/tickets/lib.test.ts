import type { DiscountCode, Order, TicketType } from '@/domain'
import {
  MAX_QTY_PER_TYPE, lookupDiscount, maxPurchasable, orderItemsSummary, quoteCart, remaining, saleStatus, soldPercent,
  toPurchaseItems,
} from './lib'

const type = (over: Partial<TicketType> = {}): TicketType => ({
  id: 'tt1', eventId: 'e1', name: 'Standard', price: 1_490_000, quota: 100, sold: 40,
  salesStart: '2026-11-01T02:00:00.000Z', salesEnd: '2026-12-01T11:00:00.000Z', ...over,
})
const code = (over: Partial<DiscountCode> = {}): DiscountCode => ({
  id: 'dc1', eventId: 'e1', code: 'TECH20', percent: 20, usageLimit: 10, used: 3, ...over,
})
const NOW = new Date('2026-11-23T05:00:00.000Z')

describe('ticket type state', () => {
  it('computes remaining and sold percentage without dividing by zero', () => {
    expect(remaining(type())).toBe(60)
    expect(remaining(type({ sold: 120 }))).toBe(0)
    expect(soldPercent(type())).toBe(40)
    expect(soldPercent(type({ sold: 120 }))).toBe(100)
    expect(soldPercent(type({ quota: 0, sold: 0 }))).toBe(0)
  })

  it('knows whether the sales window is upcoming, open or closed', () => {
    expect(saleStatus(type(), NOW)).toBe('open')
    expect(saleStatus(type({ salesStart: '2026-11-30T00:00:00.000Z' }), NOW)).toBe('upcoming')
    expect(saleStatus(type({ salesEnd: '2026-11-22T00:00:00.000Z' }), NOW)).toBe('closed')
  })

  it('limits the quantity by remaining stock, the sales window and the per-type cap', () => {
    expect(maxPurchasable(type(), NOW)).toBe(MAX_QTY_PER_TYPE)
    expect(maxPurchasable(type({ sold: 97 }), NOW)).toBe(3)
    expect(maxPurchasable(type({ sold: 100 }), NOW)).toBe(0)
    expect(maxPurchasable(type({ salesEnd: '2026-11-22T00:00:00.000Z' }), NOW)).toBe(0)
    expect(maxPurchasable(type({ salesStart: '2026-11-30T00:00:00.000Z' }), NOW)).toBe(0)
  })
})

describe('discount lookup', () => {
  const codes = [code(), code({ id: 'dc2', code: 'FULL', used: 10 })]

  it('is case- and space-insensitive and ignores an empty input', () => {
    expect(lookupDiscount(codes, ' tech20 ')).toEqual({ discount: codes[0] })
    expect(lookupDiscount(codes, '   ')).toEqual({})
  })

  it('reports an unknown or exhausted code with the same messages as the API', () => {
    expect(lookupDiscount(codes, 'NOPE')).toEqual({ error: 'Mã giảm giá không hợp lệ' })
    expect(lookupDiscount(codes, 'full')).toEqual({ error: 'Mã giảm giá đã hết lượt sử dụng' })
  })
})

describe('quoteCart', () => {
  const types = [type(), type({ id: 'tt2', name: 'VIP', price: 3_990_000 })]

  it('sums lines and ignores zero quantities and unknown types', () => {
    const q = quoteCart(types, { tt1: 2, tt2: 0, ghost: 3 })
    expect(q.lines).toEqual([{ type: types[0], qty: 2, amount: 2_980_000 }])
    expect(q).toMatchObject({ subtotal: 2_980_000, discountAmount: 0, total: 2_980_000, itemCount: 2 })
  })

  it('applies the percentage with the same rounding as the mock API', () => {
    const q = quoteCart(types, { tt1: 1, tt2: 1 }, code())
    expect(q.subtotal).toBe(5_480_000)
    expect(q.total).toBe(Math.round(5_480_000 * 0.8))
    expect(q.discountAmount).toBe(q.subtotal - q.total)
    expect(quoteCart(types, { tt1: 1 }, code({ percent: 15 })).total).toBe(Math.round(1_490_000 * 0.85))
  })

  it('is zero for an empty cart', () => {
    expect(quoteCart(types, {}, code())).toMatchObject({ subtotal: 0, total: 0, itemCount: 0, lines: [] })
  })
})

describe('helpers', () => {
  it('turns quantities into purchase items, dropping zeros', () => {
    expect(toPurchaseItems({ tt1: 2, tt2: 0, tt3: 1 })).toEqual([
      { ticketTypeId: 'tt1', qty: 2 },
      { ticketTypeId: 'tt3', qty: 1 },
    ])
  })

  it('summarises order items by ticket type name', () => {
    const order: Order = {
      id: 'o1', eventId: 'e1', attendeeId: 'a1', total: 0, status: 'paid', createdAt: '2026-11-20T03:00:00.000Z',
      items: [{ ticketTypeId: 'tt1', qty: 2, unitPrice: 1 }, { ticketTypeId: 'gone', qty: 1, unitPrice: 1 }],
    }
    expect(orderItemsSummary(order, [type()])).toBe('Standard × 2, gone × 1')
  })
})
