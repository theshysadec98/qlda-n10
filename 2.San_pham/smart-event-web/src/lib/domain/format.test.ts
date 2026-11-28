import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime, formatTime, formatVnd, formatVndShort } from './format'

describe('format', () => {
  it('formats VND with dot separators and a regular space', () => {
    expect(formatVnd(1250000)).toBe('1.250.000 ₫')
    expect(formatVnd(0)).toBe('0 ₫')
    expect(formatVnd(999)).toBe('999 ₫')
  })

  it('formats local date and date-time', () => {
    expect(formatDate('2026-12-05T08:05:00')).toBe('05/12/2026')
    expect(formatDateTime('2026-12-05T08:05:00')).toBe('05/12/2026 08:05')
    expect(formatTime('2026-12-05T08:05:00')).toBe('08:05')
  })
})

describe('formatVndShort', () => {
  it('abbreviates thousands, millions and billions', () => {
    expect(formatVndShort(0)).toBe('0')
    expect(formatVndShort(500)).toBe('500')
    expect(formatVndShort(15_000)).toBe('15 k')
    expect(formatVndShort(250_000_000)).toBe('250 tr')
    expect(formatVndShort(1_200_000_000)).toBe('1,2 tỷ')
    expect(formatVndShort(2_000_000_000)).toBe('2 tỷ')
    expect(formatVndShort(1_500_000)).toBe('1,5 tr')
  })
})
