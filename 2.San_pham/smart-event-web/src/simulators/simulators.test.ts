import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Db, Reading } from '@/domain'
import { formatVnd } from '@/lib/domain/format'
import { buildSeed } from '@/mocks/seed'
import { chat, forecastAttendance, recommendSessions, suggestStaffing, summarizeFeedback } from './ai'
import { startIotSimulator } from './iot'
import { simulateNfcTap } from './nfc'

const NOW = new Date('2026-11-23T03:00:00.000Z')
let db: Db

beforeAll(() => {
  db = buildSeed(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

const overlaps = (a: { startAt: string; endAt: string }, b: { startAt: string; endAt: string }): boolean =>
  Date.parse(a.startAt) < Date.parse(b.endAt) && Date.parse(b.startAt) < Date.parse(a.endAt)

describe('recommendSessions', () => {
  it('never returns a session overlapping the attendee schedule (or already in it)', () => {
    const attendee = db.attendees.find((a) => a.id === 'att-demo')!
    const mine = db.sessions.filter((s) => attendee.scheduleSessionIds.includes(s.id))
    expect(mine.length).toBeGreaterThan(0)
    const recs = recommendSessions(db, 'att-demo', 5)
    expect(recs.length).toBeGreaterThan(0)
    for (const r of recs) {
      expect(attendee.scheduleSessionIds).not.toContain(r.session.id)
      expect(mine.some((m) => overlaps(m, r.session))).toBe(false)
      expect(r.score).toBeGreaterThan(0)
      expect(r.reason.length).toBeGreaterThan(0)
    }
  })

  it('respects limit and does not recommend overlapping sessions to each other', () => {
    const recs = recommendSessions(db, 'att-demo', 2)
    expect(recs.length).toBeLessThanOrEqual(2)
    const [a, b] = recs
    if (a && b) expect(overlaps(a.session, b.session)).toBe(false)
  })

  it('rejects unknown attendees', () => {
    expect(() => recommendSessions(db, 'nope')).toThrow('Không tìm thấy')
  })
})

describe('recommendSessions interest matching', () => {
  function withSessions(interests: string[], tracks: string[]): Db {
    const copy = structuredClone(db)
    const attendee = copy.attendees.find((a) => a.id === 'att-demo')!
    attendee.interests = interests
    attendee.scheduleSessionIds = []
    const base = copy.sessions.find((s) => s.eventId === attendee.eventId)!
    copy.sessions = tracks.map((track, i) => ({
      ...base,
      id: `ses-test-${i}`,
      track,
      startAt: new Date(Date.UTC(2030, 0, 1 + i, 2)).toISOString(),
      endAt: new Date(Date.UTC(2030, 0, 1 + i, 3)).toISOString(),
    }))
    return copy
  }

  it('does not match a session with an empty track', () => {
    expect(recommendSessions(withSessions(['AI'], ['']), 'att-demo', 5)).toEqual([])
  })

  it('ignores empty interests', () => {
    expect(recommendSessions(withSessions(['', '  '], ['AI']), 'att-demo', 5)).toEqual([])
  })

  it('matches whole tokens only: "AI" does not match "Blockchain"', () => {
    const recs = recommendSessions(withSessions(['AI'], ['Blockchain', 'AI']), 'att-demo', 5)
    expect(recs.map((r) => r.session.track)).toEqual(['AI'])
  })

  it('is diacritics- and case-insensitive', () => {
    const recs = recommendSessions(withSessions(['bao mat'], ['Bảo mật']), 'att-demo', 5)
    expect(recs).toHaveLength(1)
  })
})

describe('chat', () => {
  it('answers revenue as total income with a ticket / sponsor / other breakdown', () => {
    const incomes = db.incomes.filter((i) => i.eventId === 'e1')
    const by = (source: string) => incomes.filter((i) => i.source === source).reduce((sum, i) => sum + i.amount, 0)
    const answer = chat(db, 'e1', 'doanh thu')
    expect(answer).toContain('Tổng thu hiện tại')
    expect(answer).toContain(formatVnd(incomes.reduce((sum, i) => sum + i.amount, 0)))
    expect(answer).toContain(`vé: ${formatVnd(by('ticket'))}, tài trợ: ${formatVnd(by('sponsor'))}`)
    expect(answer.includes('khác:')).toBe(by('other') > 0)
  })

  it('answers people count, budget, check-in and next session from real data', () => {
    const people = db.attendees.filter((a) => a.eventId === 'e1').length
    expect(chat(db, 'e1', 'Có bao nhiêu người tham dự?')).toContain(String(people))
    expect(chat(db, 'e1', 'Ngân sách đã dùng bao nhiêu?')).toMatch(/\d+%/)
    const checkIns = db.checkIns.filter((c) => c.eventId === 'e1').length
    expect(chat(db, 'e1', 'Tình hình check-in?')).toContain(String(checkIns))
    expect(chat(db, 'e1', 'Có bao nhiêu người đã check-in?')).toMatch(/Đã check-in \d+\/\d+ vé/)
    expect(chat(db, 'e1', 'Phiên tiếp theo là gì?', NOW)).toMatch(/phiên|Phiên/)
  })

  it('falls back to sample questions', () => {
    expect(chat(db, 'e1', 'xyz')).toContain('Doanh thu')
  })
})

describe('summarizeFeedback', () => {
  it('finds at least 3 topics for e3', () => {
    const s = summarizeFeedback(db, 'e3')
    expect(s.topics.length).toBeGreaterThanOrEqual(3)
    expect(s.summary.length).toBeGreaterThan(0)
    expect(s.positives.length + s.negatives.length).toBeGreaterThan(0)
  })

  it('handles events without feedback', () => {
    const s = summarizeFeedback(db, 'e2')
    expect(s.topics).toEqual([])
  })
})

describe('forecastAttendance', () => {
  it('forecasts up to the event day with the 0.82 show-up rate and actuals for the past', () => {
    const rows = forecastAttendance(db, 'e1')
    expect(rows.length).toBeGreaterThan(2)
    expect(rows.some((r) => r.actual !== undefined)).toBe(true)
    const registered = db.attendees.filter((a) => a.eventId === 'e1').length
    const last = rows[rows.length - 1]!
    expect(last.predicted).toBeGreaterThan(Math.round(registered * 0.82 * 0.9))
    const dates = rows.map((r) => r.date)
    expect(dates).toEqual(dates.toSorted())
  })
})

describe('suggestStaffing', () => {
  const zoneOf = () => db.zones.find((z) => z.eventId === 'e1')!

  it('suggests 1 staff per 50 people only for understaffed zones', () => {
    const zone = zoneOf()
    const readings: Reading[] = [{ deviceId: 'd', zoneId: zone.id, at: NOW.toISOString(), people: 400 }]
    const out = suggestStaffing(db, 'e1', readings)
    const row = out.find((r) => r.zoneId === zone.id)
    expect(row?.suggested).toBe(8)
    expect(row!.current).toBeLessThan(8)
    for (const r of out) expect(r.current).toBeLessThan(r.suggested)
  })

  it('uses the latest reading per zone', () => {
    const zone = zoneOf()
    const readings: Reading[] = [
      { deviceId: 'd', zoneId: zone.id, at: '2026-11-23T02:00:00.000Z', people: 400 },
      { deviceId: 'd', zoneId: zone.id, at: '2026-11-23T03:00:00.000Z', people: 0 },
    ]
    expect(suggestStaffing(db, 'e1', readings).find((r) => r.zoneId === zone.id)).toBeUndefined()
  })
})

describe('simulateNfcTap', () => {
  it('returns the ticket code of an NFC ticket and rejects tickets without a tag', () => {
    const withNfc = db.tickets.find((t) => t.nfcUid)!
    expect(simulateNfcTap(withNfc)).toBe(withNfc.code)
    const without = db.tickets.find((t) => !t.nfcUid)!
    expect(() => simulateNfcTap(without)).toThrow('NFC')
  })
})

describe('startIotSimulator', () => {
  const zones = () => db.zones.filter((z) => z.eventId === 'e1')
  const devices = () => db.devices.filter((d) => d.eventId === 'e1')

  it('ticks every 3000 ms and stops when asked', () => {
    vi.useFakeTimers()
    const onTick = vi.fn()
    const stop = startIotSimulator({ eventId: 'e1', zones: zones(), devices: devices(), onTick })
    vi.advanceTimersByTime(2999)
    expect(onTick).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onTick).toHaveBeenCalledTimes(1)
    stop()
    vi.advanceTimersByTime(9000)
    expect(onTick).toHaveBeenCalledTimes(1)
  })

  it('emits readings within capacity and 24-31 C, and the main hall exceeds 90%', () => {
    vi.useFakeTimers()
    const all: Reading[] = []
    const stop = startIotSimulator({ eventId: 'e1', zones: zones(), devices: devices(), intervalMs: 1000, onTick: (r) => all.push(...r) })
    vi.advanceTimersByTime(120_000)
    stop()
    expect(all.length).toBeGreaterThan(0)
    for (const r of all) {
      const zone = zones().find((z) => z.id === r.zoneId)!
      if (r.people !== undefined) {
        expect(r.people).toBeGreaterThanOrEqual(0)
        expect(r.people).toBeLessThanOrEqual(zone.capacity)
      }
      if (r.temperature !== undefined) {
        expect(r.temperature).toBeGreaterThanOrEqual(24)
        expect(r.temperature).toBeLessThanOrEqual(31)
      }
    }
    const hall = zones().find((z) => z.name === 'Sảnh chính') ?? zones().find((z) => z.name.startsWith('Sảnh'))!
    expect(all.some((r) => r.zoneId === hall.id && (r.people ?? 0) > hall.capacity * 0.9)).toBe(true)
  })

  it('is deterministic for the same start', () => {
    const run = (): Reading[] => {
      vi.useFakeTimers()
      vi.setSystemTime(NOW)
      const out: Reading[] = []
      const stop = startIotSimulator({ eventId: 'e1', zones: zones(), devices: devices(), onTick: (r) => out.push(...r) })
      vi.advanceTimersByTime(30_000)
      stop()
      return out
    }
    expect(run()).toEqual(run())
  })
})
