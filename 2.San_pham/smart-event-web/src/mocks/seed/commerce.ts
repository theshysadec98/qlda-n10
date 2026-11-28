import type { CheckIn, DiscountCode, Order, Segment, Ticket, TicketType } from '@/domain'
import type { Rng } from '../rng'
import { eventRows, iso, must, pad, type Builder, type SeedCtx } from './ctx'
import { DEMO } from './names'

/** [id suffix, name, price, quota] */
type TypeRow = [string, string, number, number]

interface EventCommerce {
  eventId: string
  codePrefix: string
  types: TypeRow[]
  /** Candidate ticket-type suffixes (with weights) per attendee segment. */
  bySegment: Partial<Record<Segment, [string, number][]>>
  /** Chance an issued ticket was already used (checked in). */
  usedRatio: number
  salesStart: number
  salesEnd: number
  discount: { code: string; percent: number; limit: number; chance: number }
}

const CONFIGS: EventCommerce[] = [
  {
    eventId: 'e1', codePrefix: 'VTS', usedRatio: 0.4, salesStart: -90, salesEnd: 1,
    types: [
      ['early', 'Early Bird', 990_000, 150], ['std', 'Standard', 1_490_000, 600], ['vip', 'VIP', 3_990_000, 100],
      ['student', 'Sinh viên', 590_000, 150], ['corp', 'Doanh nghiệp', 1_290_000, 200], ['workshop', 'Workshop', 790_000, 120],
      ['online', 'Online', 390_000, 300], ['press', 'Báo chí', 0, 50],
    ],
    bySegment: {
      standard: [['early', 25], ['std', 40], ['corp', 15], ['workshop', 10], ['online', 10]],
      vip: [['vip', 1]], student: [['student', 1]], press: [['press', 1]],
    },
    discount: { code: 'TECH20', percent: 20, limit: 100, chance: 0.12 },
  },
  {
    eventId: 'e2', codePrefix: 'XAN', usedRatio: 0, salesStart: -20, salesEnd: 44,
    types: [['early', 'Early Bird', 290_000, 300], ['std', 'Standard', 490_000, 500], ['vip', 'VIP', 1_500_000, 40], ['student', 'Sinh viên', 190_000, 100]],
    bySegment: { standard: [['early', 50], ['std', 50]], vip: [['vip', 1]], student: [['student', 1]] },
    discount: { code: 'XANH15', percent: 15, limit: 50, chance: 0.1 },
  },
  {
    eventId: 'e3', codePrefix: 'MUA', usedRatio: 0.85, salesStart: -75, salesEnd: -31,
    types: [['early', 'Early Bird', 450_000, 800], ['ga', 'Phổ thông', 650_000, 3500], ['vip', 'VIP', 2_200_000, 300]],
    bySegment: { standard: [['early', 35], ['ga', 65]], vip: [['vip', 1]] },
    discount: { code: 'MUA10', percent: 10, limit: 200, chance: 0.1 },
  },
]

function weighted(rng: Rng, options: [string, number][]): string {
  let roll = rng.next() * options.reduce((s, [, w]) => s + w, 0)
  for (const [key, w] of options) {
    roll -= w
    if (roll < 0) return key
  }
  return must(options[0])[0]
}

/**
 * e1 check-in time: uniformly between today's 08:00 opening and now. If the event has not opened yet
 * (now <= 08:00), use yesterday's 08:00-18:00 window so check-ins are never in the future.
 */
function e1CheckInAt(ctx: SeedCtx, u: number): Date {
  const open = ctx.at(0, 8).getTime()
  const now = ctx.now.getTime()
  if (now > open) return new Date(open + u * (now - open))
  const from = ctx.at(-1, 8).getTime()
  return new Date(from + u * (ctx.at(-1, 18).getTime() - from))
}

function nfcUid(rng: Rng): string {
  return `NFC-${rng.int(0x10000000, 0xffffffff).toString(16).toUpperCase()}`
}

function buildEventCommerce(rng: Rng, ctx: SeedCtx, cfg: EventCommerce) {
  const e = cfg.eventId
  const types: TicketType[] = cfg.types.map(([key, name, price, quota]) => ({
    id: `tt-${e}-${key}`, eventId: e, name, price, quota, sold: 0,
    salesStart: iso(ctx.at(cfg.salesStart, 9)), salesEnd: iso(ctx.at(cfg.salesEnd, 18)),
  }))
  const price = new Map(types.map((t) => [t.id, t.price]))
  const checkinStaff = eventRows(ctx.db.staff, e).filter((s) => s.position === 'checkin')
  const orders: Order[] = []
  const tickets: Ticket[] = []
  const checkIns: CheckIn[] = []
  let discountUsed = 0

  eventRows(ctx.db.attendees, e).forEach((attendee, i) => {
    const isDemo = attendee.id === DEMO.attendeeId
    const typeId = isDemo ? `tt-${e}-std` : `tt-${e}-${weighted(rng, cfg.bySegment[attendee.segment] ?? cfg.bySegment.standard ?? [])}`
    const unit = price.get(typeId) ?? 0
    const discounted = !isDemo && attendee.segment === 'standard' && unit > 0 && rng.next() < cfg.discount.chance
    const refunded = !isDemo && rng.next() < 0.03
    const n = i + (e === 'e1' ? 0 : 1)
    const orderId = isDemo ? 'ord-demo' : `ord-${e}-${pad(n)}`
    if (discounted) discountUsed++
    orders.push({
      id: orderId, eventId: e, attendeeId: attendee.id,
      items: [{ ticketTypeId: typeId, qty: 1, unitPrice: unit }],
      ...(discounted ? { discountCode: cfg.discount.code } : {}),
      total: discounted ? Math.round(unit * (1 - cfg.discount.percent / 100)) : unit,
      status: refunded ? 'refunded' : 'paid',
      createdAt: iso(new Date(Date.parse(attendee.createdAt) + 2 * 3_600_000)),
    })

    const used = !isDemo && !refunded && rng.next() < cfg.usedRatio
    const ticket: Ticket = {
      id: isDemo ? 'tk-demo' : `tk-${e}-${pad(n)}`,
      code: isDemo ? 'VTS-DEMO-01' : `${cfg.codePrefix}-${pad(n, 4)}`,
      eventId: e, ticketTypeId: typeId, attendeeId: attendee.id, orderId,
      status: refunded ? 'cancelled' : used ? 'used' : 'valid',
      ...(isDemo ? { nfcUid: 'NFC-DEMO0001' } : rng.next() < 0.35 ? { nfcUid: nfcUid(rng) } : {}),
    }
    tickets.push(ticket)
    const type = types.find((t) => t.id === typeId)
    if (type && !refunded) type.sold++

    const staffMember = checkinStaff[i % Math.max(checkinStaff.length, 1)]
    if (used && staffMember) {
      checkIns.push({
        id: `ci-${ticket.id}`, ticketId: ticket.id, eventId: e,
        method: ticket.nfcUid && rng.next() < 0.5 ? 'nfc' : rng.next() < 0.9 ? 'qr' : 'manual',
        gate: rng.pick(['Cổng A', 'Cổng B', 'Cổng VIP']),
        staffId: staffMember.id,
        at: iso(e === 'e1' ? e1CheckInAt(ctx, rng.next()) : ctx.at(-31, 16, rng.int(0, 100))),
      })
    }
  })

  const d = cfg.discount
  const discountCode: DiscountCode = {
    id: `dc-${e}-1`, eventId: e, code: d.code, percent: d.percent, usageLimit: d.limit, used: discountUsed,
  }
  return { types, orders, tickets, checkIns, discountCode }
}

/** Ticket types, discount codes, orders, tickets and check-ins. Needs attendees and staff in ctx.db. */
export const buildCommerce: Builder = (rng, ctx) => {
  const parts = CONFIGS.map((cfg) => buildEventCommerce(rng, ctx, cfg))
  return {
    ticketTypes: parts.flatMap((p) => p.types),
    discountCodes: parts.map((p) => p.discountCode),
    orders: parts.flatMap((p) => p.orders),
    tickets: parts.flatMap((p) => p.tickets),
    checkIns: parts.flatMap((p) => p.checkIns),
  }
}
