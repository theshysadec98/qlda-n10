/** A time range given as ISO strings. */
export interface TimeRange {
  startAt: string
  endAt: string
}

/** True when two time ranges share time, treated as half-open `[start, end)` (touching ends do not overlap). */
export function intervalsOverlap(a: TimeRange, b: TimeRange): boolean {
  return Date.parse(a.startAt) < Date.parse(b.endAt) && Date.parse(b.startAt) < Date.parse(a.endAt)
}
