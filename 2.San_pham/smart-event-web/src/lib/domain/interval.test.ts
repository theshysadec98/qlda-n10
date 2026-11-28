import { describe, expect, it } from 'vitest'
import { intervalsOverlap } from './interval'

const at = (hhmm: string) => `2026-12-01T${hhmm}:00+07:00`
const span = (a: string, b: string) => ({ startAt: at(a), endAt: at(b) })

describe('intervalsOverlap', () => {
  it('is true when ranges share time', () => {
    expect(intervalsOverlap(span('09:00', '10:00'), span('09:30', '10:30'))).toBe(true)
    expect(intervalsOverlap(span('09:00', '12:00'), span('10:00', '11:00'))).toBe(true)
  })
  it('treats ranges as half-open: touching ends do not overlap', () => {
    expect(intervalsOverlap(span('09:00', '10:00'), span('10:00', '11:00'))).toBe(false)
    expect(intervalsOverlap(span('10:00', '11:00'), span('09:00', '10:00'))).toBe(false)
  })
  it('is false for disjoint ranges', () => {
    expect(intervalsOverlap(span('08:00', '09:00'), span('13:00', '14:00'))).toBe(false)
  })
})
