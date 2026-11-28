import type { Session } from '@/domain'
import { findSessionConflicts } from '@/lib/domain/program'
import {
  assignLanes, blockPlacement, describeConflicts, draftConflicts, filterByTrack, groupByDay, overlappingSessions, sessionDays,
  sessionFormSchema, sessionFormValues, sessionsOnDay, slotGrid, toLocalInput, toSessionInput, tracksOf,
} from './lib'

const at = (day: number, h: number, m = 0): string => new Date(2026, 11, day, h, m).toISOString()
const session = (id: string, day: number, sh: number, sm: number, eh: number, em: number, extra: Partial<Session> = {}): Session => ({
  id, eventId: 'e1', roomId: 'r1', title: `T-${id}`, track: 'AI', startAt: at(day, sh, sm), endAt: at(day, eh, em), speakerIds: [], ...extra,
})

const A = session('a', 1, 9, 0, 10, 0)
const B = session('b', 1, 9, 30, 11, 15, { roomId: 'r2', track: 'Cloud' })
const C = session('c', 2, 14, 0, 15, 0)

describe('days and grouping', () => {
  it('lists distinct local days ascending and groups sessions by time', () => {
    expect(sessionDays([C, B, A])).toEqual(['2026-12-01', '2026-12-02'])
    expect(sessionsOnDay([B, A, C], '2026-12-01').map((s) => s.id)).toEqual(['a', 'b'])
    expect(groupByDay([C, B, A]).map((g) => [g.day, g.sessions.map((s) => s.id)])).toEqual([
      ['2026-12-01', ['a', 'b']],
      ['2026-12-02', ['c']],
    ])
    expect(groupByDay([])).toEqual([])
  })

  it('filters by track and lists tracks', () => {
    expect(filterByTrack([A, B, C], 'Cloud')).toEqual([B])
    expect(filterByTrack([A, B, C], null)).toHaveLength(3)
    expect(tracksOf([A, B, C])).toEqual(['AI', 'Cloud'])
  })
})

describe('slotGrid and blockPlacement', () => {
  it('spans 30-minute rows from the earliest start to the latest end, rounding outwards', () => {
    const grid = slotGrid([A, B])
    expect(grid).toMatchObject({ startMinute: 9 * 60, rows: 5 })
    expect(grid?.labels).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00'])
  })

  it('is null without sessions', () => {
    expect(slotGrid([])).toBeNull()
  })

  it('places blocks by start row and duration', () => {
    const grid = slotGrid([A, B])!
    expect(blockPlacement(A, grid)).toEqual({ row: 0, span: 2 })
    expect(blockPlacement(B, grid)).toEqual({ row: 1, span: 4 })
  })

  it('gives short sessions one row and cuts at midnight', () => {
    const short = session('s', 1, 9, 0, 9, 10)
    const grid = slotGrid([short])!
    expect(blockPlacement(short, grid)).toEqual({ row: 0, span: 1 })
    const late: Session = { ...short, id: 'l', startAt: at(1, 23, 0), endAt: at(2, 1, 0) }
    expect(slotGrid([late])).toMatchObject({ startMinute: 23 * 60, rows: 2 })
  })
})

describe('overlaps and conflicts', () => {
  it('finds overlapping sessions excluding itself and touching ends', () => {
    expect(overlappingSessions(A, [A, B, C]).map((s) => s.id)).toEqual(['b'])
    expect(overlappingSessions(session('x', 1, 10, 0, 11, 0), [A])).toEqual([])
  })

  it('previews the conflicts of an unsaved draft (room and speaker)', () => {
    const base = session('a', 1, 9, 0, 10, 0, { speakerIds: ['s1'] })
    const draft = { eventId: 'e1', roomId: 'r1', title: 'Mới', track: 'AI', startAt: at(1, 9, 30), endAt: at(1, 10, 30), speakerIds: ['s1'] }
    expect(draftConflicts(draft, [base]).map((c) => c.kind).sort()).toEqual(['room', 'speaker'])
    expect(draftConflicts({ ...draft, roomId: 'r2', speakerIds: [] }, [base])).toEqual([])
  })

  it('ignores the stored version when previewing an edit', () => {
    const base = session('a', 1, 9, 0, 10, 0)
    expect(draftConflicts({ ...base, startAt: at(1, 11, 0), endAt: at(1, 12, 0) }, [base])).toEqual([])
  })

  it('does not report conflicts already present among other sessions', () => {
    const x = session('x', 1, 9, 0, 10, 0)
    const y = session('y', 1, 9, 0, 10, 0)
    const draft = { eventId: 'e1', roomId: 'r9', title: 'N', track: 'AI', startAt: at(1, 15, 0), endAt: at(1, 16, 0), speakerIds: [] }
    expect(findSessionConflicts([x, y])).toHaveLength(1)
    expect(draftConflicts(draft, [x, y])).toEqual([])
  })

  it('describes conflicts with room and speaker names', () => {
    const a = session('a', 1, 9, 0, 10, 0, { speakerIds: ['s1'] })
    const b = session('b', 1, 9, 30, 10, 30, { speakerIds: ['s1'] })
    const lines = describeConflicts(findSessionConflicts([a, b]), [{ id: 'r1', eventId: 'e1', name: 'Phòng A', capacity: 10 }], [
      { id: 's1', name: 'Lan Anh', title: '', company: '' },
    ])
    expect(lines.map((l) => l.label)).toEqual(['Trùng phòng', 'Trùng diễn giả'])
    expect(lines[0]?.detail).toContain('Phòng A')
    expect(lines[1]?.detail).toContain('Lan Anh')
  })
})

describe('session form', () => {
  const valid = { title: ' Phiên mới ', track: 'AI', roomId: 'r1', startAt: '2026-12-01T09:00', endAt: '2026-12-01T10:00', speakerIds: ['s1'] }

  it('requires title, track and room, and an end after the start', () => {
    expect(sessionFormSchema.safeParse({ ...valid, title: '  ', track: '', roomId: '' }).success).toBe(false)
    const reversed = sessionFormSchema.safeParse({ ...valid, endAt: '2026-12-01T09:00' })
    expect(reversed.success ? [] : reversed.error.issues.map((i) => i.message)).toEqual(['Giờ kết thúc phải sau giờ bắt đầu'])
    expect(sessionFormSchema.safeParse(valid).success).toBe(true)
  })

  it('round-trips through the API input', () => {
    const input = toSessionInput(valid, 'e1', 'ses-1')
    expect(input).toMatchObject({ id: 'ses-1', eventId: 'e1', title: 'Phiên mới', speakerIds: ['s1'] })
    expect(toSessionInput(valid, 'e1')).not.toHaveProperty('id')
    const back = sessionFormValues({ ...input, id: 'ses-1' }, 'r9', '2026-12-05')
    expect(back).toMatchObject({ startAt: '2026-12-01T09:00', endAt: '2026-12-01T10:00', roomId: 'r1' })
    expect(toLocalInput(input.startAt)).toBe('2026-12-01T09:00')
  })

  it('defaults a new session to 09:00-10:00 on the selected day', () => {
    expect(sessionFormValues(undefined, 'r2', '2026-12-05')).toMatchObject({
      roomId: 'r2', startAt: '2026-12-05T09:00', endAt: '2026-12-05T10:00', speakerIds: [],
    })
  })
})

describe('assignLanes', () => {
  const ids = ['r1', 'r2']

  it('gives non-overlapping sessions of a room one lane each', () => {
    const lanes = assignLanes([A, session('n', 1, 10, 0, 11, 0)], ids)
    expect(lanes.get('a')).toEqual({ lane: 0, lanes: 1 })
    expect(lanes.get('n')).toEqual({ lane: 0, lanes: 1 })
  })

  it('puts sessions with identical times in the same room into 2 lanes', () => {
    const twin = session('twin', 1, 9, 0, 10, 0)
    const lanes = assignLanes([A, twin], ids)
    expect([lanes.get('a')?.lane, lanes.get('twin')?.lane].sort()).toEqual([0, 1])
    expect(lanes.get('a')?.lanes).toBe(2)
    expect(lanes.get('twin')?.lanes).toBe(2)
  })

  it('does not share lanes across rooms and reuses a free lane inside a cluster', () => {
    const lanes = assignLanes([A, B, session('c3', 1, 10, 0, 10, 45)], ids)
    expect(lanes.get('a')).toEqual({ lane: 0, lanes: 1 })
    expect(lanes.get('b')).toEqual({ lane: 0, lanes: 1 })
    const x = session('x', 1, 9, 0, 10, 0)
    const y = session('y', 1, 9, 30, 11, 0)
    const z = session('z', 1, 10, 0, 11, 0)
    const cluster = assignLanes([x, y, z], ids)
    expect(cluster.get('x')).toEqual({ lane: 0, lanes: 2 })
    expect(cluster.get('y')).toEqual({ lane: 1, lanes: 2 })
    expect(cluster.get('z')).toEqual({ lane: 0, lanes: 2 })
  })

  it('groups sessions of unknown rooms together in the unassigned column', () => {
    const lanes = assignLanes([session('u1', 1, 9, 0, 10, 0, { roomId: 'zz' }), session('u2', 1, 9, 0, 10, 0, { roomId: 'yy' })], ids)
    expect(lanes.get('u1')?.lanes).toBe(2)
  })
})

describe('session form dates', () => {
  it('rejects unparsable dates instead of throwing', () => {
    const result = sessionFormSchema.safeParse({ title: 'T', track: 'AI', roomId: 'r1', startAt: 'khong-hop-le', endAt: '2026-12-01T10:00', speakerIds: [] })
    expect(result.success ? [] : result.error.issues.map((i) => i.message)).toEqual(['Giờ bắt đầu không hợp lệ'])
  })
})
