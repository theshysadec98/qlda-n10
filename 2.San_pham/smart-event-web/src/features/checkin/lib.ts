import type { CheckIn, Ticket } from '@/domain'
import { checkInRate } from '@/lib/domain/checkin'

/** Gates the staff can work at. */
export const GATES = ['Cổng A', 'Cổng B', 'Cổng C', 'Cổng VIP'] as const
export type Gate = (typeof GATES)[number]

const GATE_KEY = 'smartevent.checkin.gate'

/** Gate remembered from the last visit; the first gate when nothing (valid) is stored or storage is blocked. */
export function loadGate(): Gate {
  try {
    const saved = localStorage.getItem(GATE_KEY)
    return GATES.find((g) => g === saved) ?? GATES[0]
  } catch {
    return GATES[0]
  }
}

/** Remembers `gate` for next time; silently does nothing when storage is unavailable. */
export function saveGate(gate: Gate): void {
  try {
    localStorage.setItem(GATE_KEY, gate)
  } catch {
    // storage blocked: the gate just is not remembered
  }
}

export interface CheckInStats {
  checkedIn: number
  total: number
  /** Rounded percentage, 0 when there are no tickets. */
  percent: number
}

/** Checked-in (used) tickets against all non-cancelled tickets of the event. */
export function checkInStats(tickets: Ticket[]): CheckInStats {
  const active = tickets.filter((t) => t.status !== 'cancelled')
  const checkedIn = active.filter((t) => t.status === 'used').length
  return { checkedIn, total: active.length, percent: Math.round(checkInRate(checkedIn, active.length)) }
}

export interface RecentCheckIn {
  checkIn: CheckIn
  ticket: Ticket
}

/** The newest `limit` check-ins (newest first) joined with their ticket; rows whose ticket is unknown are dropped. */
export function recentCheckIns(checkIns: CheckIn[], tickets: Ticket[], limit = 10): RecentCheckIn[] {
  const byId = new Map(tickets.map((t) => [t.id, t]))
  return [...checkIns]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .flatMap((checkIn) => {
      const ticket = byId.get(checkIn.ticketId)
      return ticket ? [{ checkIn, ticket }] : []
    })
    .slice(0, limit)
}

/** Sample NFC cards: tickets with a tag, still-valid ones first. */
export function nfcSampleTickets(tickets: Ticket[]): Ticket[] {
  const rank = (t: Ticket) => (t.status === 'valid' ? 0 : 1)
  return tickets.filter((t) => t.nfcUid).sort((a, b) => rank(a) - rank(b) || a.code.localeCompare(b.code))
}

/** Returns `accept(code)`: false when the same code was accepted less than `windowMs` ago (camera re-reads the same QR many times). */
export function createCodeDebouncer(windowMs: number, now: () => number = Date.now): (code: string) => boolean {
  let last = ''
  let lastAt = Number.NEGATIVE_INFINITY
  return (code) => {
    const t = now()
    if (code === last && t - lastAt < windowMs) return false
    last = code
    lastAt = t
    return true
  }
}

/** Short beep and vibration for a check-in result; every Web API is feature-checked so it is a no-op where unsupported (jsdom). */
export function signalResult(ok: boolean): void {
  try {
    navigator.vibrate?.(ok ? 80 : [120, 60, 120])
  } catch {
    // vibration is optional
  }
  try {
    const Ctx = typeof AudioContext === 'undefined' ? undefined : AudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    osc.frequency.value = ok ? 880 : 220
    osc.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.15)
    osc.onended = () => void ctx.close()
  } catch {
    // audio is optional
  }
}
