import type { Db, Ticket } from '@/domain'

export type CheckInFailReason = 'empty' | 'not_found' | 'wrong_event' | 'already_used' | 'cancelled'

export type CheckInResult =
  | { ok: true; ticket: Ticket }
  | { ok: false; reason: CheckInFailReason; ticket?: Ticket }

export const CHECKIN_REASON_LABEL: Record<CheckInFailReason, string> = {
  empty: 'Chưa nhập mã vé',
  not_found: 'Không tìm thấy vé',
  wrong_event: 'Vé không thuộc sự kiện này',
  already_used: 'Vé đã được check-in',
  cancelled: 'Vé đã bị hủy',
}

/**
 * Validates a scanned/typed ticket code for an event. Code matching is trimmed and case-insensitive.
 * Check order: empty, not_found, wrong_event, cancelled, already_used.
 */
export function validateCheckIn(code: string, eventId: string, db: Pick<Db, 'tickets'>): CheckInResult {
  const normalized = code.trim().toLowerCase()
  if (!normalized) return { ok: false, reason: 'empty' }
  const ticket = db.tickets.find((t) => t.code.toLowerCase() === normalized)
  if (!ticket) return { ok: false, reason: 'not_found' }
  if (ticket.eventId !== eventId) return { ok: false, reason: 'wrong_event', ticket }
  if (ticket.status === 'cancelled') return { ok: false, reason: 'cancelled', ticket }
  if (ticket.status === 'used') return { ok: false, reason: 'already_used', ticket }
  return { ok: true, ticket }
}

/** Checked-in share of all tickets, in percent (0 when there are no tickets). */
export function checkInRate(checkedIn: number, total: number): number {
  return total === 0 ? 0 : (checkedIn / total) * 100
}
