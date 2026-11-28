import type { PurchaseInput } from '@/api/types'
import type { DiscountCode, Order, TicketType } from '@/domain'

/** Most tickets of one type in a single purchase (UI limit, the API only checks stock). */
export const MAX_QTY_PER_TYPE = 10

export type SaleStatus = 'upcoming' | 'open' | 'closed'

export function remaining(type: TicketType): number {
  return Math.max(0, type.quota - type.sold)
}

/** Sold share of the quota, 0-100 (0 for a type without quota). */
export function soldPercent(type: TicketType): number {
  return type.quota > 0 ? Math.min(100, (type.sold / type.quota) * 100) : 0
}

export function saleStatus(type: TicketType, now: Date): SaleStatus {
  if (now.getTime() < Date.parse(type.salesStart)) return 'upcoming'
  return now.getTime() > Date.parse(type.salesEnd) ? 'closed' : 'open'
}

/** How many tickets of this type can be bought now: 0 outside the sales window or when sold out. */
export function maxPurchasable(type: TicketType, now: Date): number {
  return saleStatus(type, now) === 'open' ? Math.min(remaining(type), MAX_QTY_PER_TYPE) : 0
}

/**
 * Looks a discount code up the way `api.orders.purchase` does (case/space-insensitive, same messages).
 * Empty input gives `{}`; an unusable code gives `{ error }`.
 */
export function lookupDiscount(codes: readonly DiscountCode[], input: string): { discount?: DiscountCode; error?: string } {
  const wanted = input.trim().toLowerCase()
  if (!wanted) return {}
  const discount = codes.find((c) => c.code.toLowerCase() === wanted)
  if (!discount) return { error: 'Mã giảm giá không hợp lệ' }
  if (discount.used >= discount.usageLimit) return { error: 'Mã giảm giá đã hết lượt sử dụng' }
  return { discount }
}

export interface CartLine {
  type: TicketType
  qty: number
  amount: number
}

export interface CartQuote {
  lines: CartLine[]
  itemCount: number
  subtotal: number
  discountAmount: number
  total: number
}

/** Live price preview; the total uses the same formula as the mock API: `round(subtotal * (1 - percent / 100))`. */
export function quoteCart(types: readonly TicketType[], quantities: Readonly<Record<string, number>>, discount?: DiscountCode): CartQuote {
  const lines: CartLine[] = []
  for (const type of types) {
    const qty = quantities[type.id] ?? 0
    if (qty > 0) lines.push({ type, qty, amount: type.price * qty })
  }
  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0)
  const total = discount ? Math.round(subtotal * (1 - discount.percent / 100)) : subtotal
  return { lines, itemCount: lines.reduce((sum, l) => sum + l.qty, 0), subtotal, discountAmount: subtotal - total, total }
}

export function toPurchaseItems(quantities: Readonly<Record<string, number>>): PurchaseInput['items'] {
  return Object.entries(quantities)
    .filter(([, qty]) => qty > 0)
    .map(([ticketTypeId, qty]) => ({ ticketTypeId, qty }))
}

/** "Standard × 2, VIP × 1". */
export function orderItemsSummary(order: Order, types: readonly TicketType[]): string {
  return order.items
    .map((item) => `${types.find((t) => t.id === item.ticketTypeId)?.name ?? item.ticketTypeId} × ${item.qty}`)
    .join(', ')
}
