import type { Feedback, Session } from '@/domain'
import {
  averageRating,
  feedbackFormSchema,
  npsBand,
  scoreDistribution,
  sessionAverages,
  toFeedbackInput,
} from './lib'

const fb = (over: Partial<Feedback>): Feedback => ({
  id: 'fb-x',
  eventId: 'e1',
  attendeeId: 'a1',
  nps: 8,
  rating: 4,
  comment: '',
  sessionRatings: [],
  createdAt: '2026-11-20T10:00:00.000Z',
  ...over,
})

const session = (id: string, title: string): Session => ({
  id,
  eventId: 'e1',
  roomId: 'r1',
  title,
  track: 'T',
  startAt: '2026-11-20T09:00:00.000Z',
  endAt: '2026-11-20T10:00:00.000Z',
  speakerIds: [],
})

describe('scoreDistribution', () => {
  it('returns 11 buckets 0..10 with counts and a group per bucket', () => {
    const rows = [fb({ nps: 0 }), fb({ nps: 10 }), fb({ nps: 10 }), fb({ nps: 7 }), fb({ nps: 9 })]
    const d = scoreDistribution(rows)
    expect(d).toHaveLength(11)
    expect(d.map((b) => b.score)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(d[0]).toMatchObject({ count: 1, group: 'detractor' })
    expect(d[7]).toMatchObject({ count: 1, group: 'passive' })
    expect(d[9]).toMatchObject({ count: 1, group: 'promoter' })
    expect(d[10]).toMatchObject({ count: 2, group: 'promoter' })
    expect(d.reduce((s, b) => s + b.count, 0)).toBe(rows.length)
  })

  it('is all zeros for no feedback', () => {
    expect(scoreDistribution([]).every((b) => b.count === 0)).toBe(true)
  })
})

describe('sessionAverages', () => {
  const sessions = [session('s1', 'Khai mạc'), session('s2', 'AI & Dữ liệu'), session('s3', 'Không ai chấm')]

  it('averages ratings per session, sorted by average desc, skipping unrated sessions', () => {
    const rows = [
      fb({ sessionRatings: [{ sessionId: 's1', rating: 5 }, { sessionId: 's2', rating: 2 }] }),
      fb({ sessionRatings: [{ sessionId: 's1', rating: 4 }] }),
      fb({ sessionRatings: [{ sessionId: 'unknown', rating: 1 }] }),
    ]
    expect(sessionAverages(rows, sessions)).toEqual([
      { sessionId: 's1', title: 'Khai mạc', average: 4.5, count: 2 },
      { sessionId: 's2', title: 'AI & Dữ liệu', average: 2, count: 1 },
    ])
  })

  it('is empty when nobody rated a session', () => {
    expect(sessionAverages([fb({})], sessions)).toEqual([])
  })
})

describe('npsBand', () => {
  it.each([
    [-100, 'red'],
    [-1, 'red'],
    [0, 'amber'],
    [29, 'amber'],
    [30, 'green'],
    [70, 'green'],
    [71, 'emerald'],
    [100, 'emerald'],
  ])('maps %i to %s', (nps, key) => {
    expect(npsBand(nps).key).toBe(key)
  })
})

describe('averageRating', () => {
  it('is the mean, and 0 for no feedback (no NaN)', () => {
    expect(averageRating([fb({ rating: 5 }), fb({ rating: 4 })])).toBe(4.5)
    expect(averageRating([])).toBe(0)
  })
})

describe('feedback form', () => {
  it('requires NPS and rating with Vietnamese messages', () => {
    const r = feedbackFormSchema.safeParse({ comment: '', sessionRatings: {} })
    expect(r.success).toBe(false)
    const messages = r.success ? [] : r.error.issues.map((i) => i.message)
    expect(messages).toContain('Vui lòng chọn điểm NPS')
    expect(messages).toContain('Vui lòng chọn đánh giá chung')
  })

  it('rejects comments over 1000 characters', () => {
    const r = feedbackFormSchema.safeParse({ nps: 9, rating: 5, comment: 'a'.repeat(1001), sessionRatings: {} })
    expect(r.success).toBe(false)
  })

  it('builds the Api input keeping only rated sessions of the schedule, in schedule order', () => {
    const input = toFeedbackInput(
      { nps: 9, rating: 5, comment: '  Tuyệt  ', sessionRatings: { s2: 4, s1: 5, zzz: 3 } },
      'e1',
      'att-demo',
      ['s1', 's2', 's3'],
    )
    expect(input).toEqual({
      eventId: 'e1',
      attendeeId: 'att-demo',
      nps: 9,
      rating: 5,
      comment: 'Tuyệt',
      sessionRatings: [{ sessionId: 's1', rating: 5 }, { sessionId: 's2', rating: 4 }],
    })
  })
})
