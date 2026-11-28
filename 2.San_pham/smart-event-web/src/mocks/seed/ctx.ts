import type { Db } from '@/domain'
import type { Rng } from '../rng'

const HOUR = 3_600_000
const DAY = 24 * HOUR
const VN_OFFSET = 7 * HOUR

/** Shared state handed to every seed builder; `db` accumulates slices built so far. */
export interface SeedCtx {
  now: Date
  db: Db
  /** Local (UTC+7) wall-clock time `dayOffset` days from today at hour:minute (minute may exceed 59). */
  at(dayOffset: number, hour: number, minute?: number): Date
  minutesAgo(minutes: number): Date
}

/** A builder returns only the collections it owns. */
export type Slice = Partial<Db>
export type Builder = (rng: Rng, ctx: SeedCtx) => Slice

export function createCtx(now: Date, db: Db): SeedCtx {
  const localMidnight = Math.floor((now.getTime() + VN_OFFSET) / DAY) * DAY - VN_OFFSET
  return {
    now,
    db,
    at: (dayOffset, hour, minute = 0) =>
      new Date(localMidnight + dayOffset * DAY + hour * HOUR + minute * 60_000),
    minutesAgo: (minutes) => new Date(now.getTime() - minutes * 60_000),
  }
}

export const iso = (d: Date): string => d.toISOString()
export const pad = (n: number, width = 3): string => String(n).padStart(width, '0')
export const eventRows = <T extends { eventId: string }>(rows: T[], eventId: string): T[] =>
  rows.filter((r) => r.eventId === eventId)

/** Unwrap an indexed lookup that must exist; seed bugs fail loudly instead of producing dangling ids. */
export function must<T>(value: T | undefined, what = 'seed reference'): T {
  if (value === undefined) throw new Error(`Missing ${what}`)
  return value
}
