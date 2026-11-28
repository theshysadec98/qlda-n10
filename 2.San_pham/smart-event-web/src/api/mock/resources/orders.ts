import type { Db, DiscountCode, Order, Ticket } from '@/domain'
import type { Api, PurchaseInput } from '../../types'
import { withLatency } from '../delay'
import { mutate, newId } from '../store'
import { copy, findById, matches, read, readById } from '../util'

/** Ticket code prefix of an event (from its existing codes), `VTS` when it has none. */
function codePrefix(db: Db, eventId: string): string {
  for (const t of db.tickets) {
    const m = t.eventId === eventId ? /^(.+)-\d{4}$/.exec(t.code) : null
    if (m?.[1]) return m[1]
  }
  return 'VTS'
}

function nextSequence(db: Db, prefix: string): number {
  const pattern = new RegExp(`^${prefix}-(\\d{4})$`)
  let max = 0
  for (const t of db.tickets) {
    const m = pattern.exec(t.code)
    if (m?.[1]) max = Math.max(max, Number(m[1]))
  }
  return max + 1
}

function findDiscount(db: Db, input: PurchaseInput): DiscountCode | undefined {
  if (!input.discountCode?.trim()) return undefined
  const wanted = input.discountCode.trim().toLowerCase()
  const code = db.discountCodes.find((d) => d.eventId === input.eventId && d.code.toLowerCase() === wanted)
  if (!code) throw new Error('Mã giảm giá không hợp lệ')
  if (code.used >= code.usageLimit) throw new Error('Mã giảm giá đã hết lượt sử dụng')
  return code
}

function purchase(db: Db, input: PurchaseInput): { order: Order; tickets: Ticket[] } {
  findById(db.events, 'sự kiện', input.eventId)
  const attendee = findById(db.attendees, 'người tham dự', input.attendeeId)
  if (attendee.eventId !== input.eventId) throw new Error('Không tìm thấy người tham dự')
  if (input.items.length === 0 || input.items.some((i) => !Number.isInteger(i.qty) || i.qty <= 0)) {
    throw new Error('Số lượng vé không hợp lệ')
  }

  // Validate everything before mutating anything.
  const lines = input.items.map((item) => {
    const type = findById(db.ticketTypes, 'loại vé', item.ticketTypeId)
    if (type.eventId !== input.eventId) throw new Error('Không tìm thấy loại vé')
    const now = Date.now()
    if (now < Date.parse(type.salesStart)) throw new Error('Chưa mở bán')
    if (now > Date.parse(type.salesEnd)) throw new Error('Đã đóng bán')
    return { type, qty: item.qty }
  })
  for (const type of new Set(lines.map((l) => l.type))) {
    const qty = lines.filter((l) => l.type === type).reduce((s, l) => s + l.qty, 0)
    if (type.sold + qty > type.quota) throw new Error('Hết vé')
  }
  const discount = findDiscount(db, input)

  const subtotal = lines.reduce((s, l) => s + l.type.price * l.qty, 0)
  const total = discount ? Math.round(subtotal * (1 - discount.percent / 100)) : subtotal
  const order: Order = {
    id: newId('ord', db.orders),
    eventId: input.eventId,
    attendeeId: input.attendeeId,
    items: lines.map((l) => ({ ticketTypeId: l.type.id, qty: l.qty, unitPrice: l.type.price })),
    ...(discount ? { discountCode: discount.code } : {}),
    total,
    status: 'paid',
    createdAt: new Date().toISOString(),
  }

  const prefix = codePrefix(db, input.eventId)
  let seq = nextSequence(db, prefix)
  const issued: Ticket[] = []
  for (const line of lines) {
    for (let i = 0; i < line.qty; i++) {
      issued.push({
        id: newId('tk', [...db.tickets, ...issued]),
        code: `${prefix}-${String(seq++).padStart(4, '0')}`,
        eventId: input.eventId,
        ticketTypeId: line.type.id,
        attendeeId: input.attendeeId,
        orderId: order.id,
        status: 'valid',
      })
    }
    line.type.sold += line.qty
  }
  if (discount) discount.used += 1
  db.orders.push(order)
  db.tickets.push(...issued)
  db.incomes.push({ id: newId('inc', db.incomes), eventId: input.eventId, source: 'ticket', amount: total, note: `Đơn ${order.id}` })
  return { order, tickets: issued }
}

export const orders: Api['orders'] = {
  list: (params) => read((db) => db.orders.filter((o) => matches(o, params))),
  get: (id) => readById((db) => db.orders, 'đơn hàng', id),
  purchase: (input, actorId) =>
    withLatency(() => copy(mutate({ actorId, action: 'Mua vé', target: input.attendeeId }, (db) => purchase(db, input)))),
}
