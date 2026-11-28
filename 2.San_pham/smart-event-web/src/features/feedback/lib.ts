import { z } from 'zod'
import type { Feedback, Session } from '@/domain'
import type { FeedbackInput } from '@/api/types'

/** Maximum length of the free-text comment. */
export const COMMENT_MAX = 1000

export type NpsGroup = 'promoter' | 'passive' | 'detractor'

export interface ScoreBucket {
  score: number
  count: number
  group: NpsGroup
}

/** Standard NPS grouping of a 0–10 score. */
function groupOf(score: number): NpsGroup {
  if (score >= 9) return 'promoter'
  return score <= 6 ? 'detractor' : 'passive'
}

/** Number of responses per NPS score 0..10 (always 11 buckets), tagged with their NPS group. */
export function scoreDistribution(feedback: readonly Feedback[]): ScoreBucket[] {
  const counts = Array.from({ length: 11 }, () => 0)
  for (const f of feedback) counts[f.nps] = (counts[f.nps] ?? 0) + 1
  return counts.map((count, score) => ({ score, count, group: groupOf(score) }))
}

export interface SessionAverage {
  sessionId: string
  title: string
  average: number
  count: number
}

/** Average per-session rating, best first; sessions nobody rated (and unknown ids) are left out. */
export function sessionAverages(feedback: readonly Feedback[], sessions: readonly Session[]): SessionAverage[] {
  const titles = new Map(sessions.map((s) => [s.id, s.title]))
  const sums = new Map<string, { sum: number; count: number }>()
  for (const f of feedback) {
    for (const r of f.sessionRatings) {
      if (!titles.has(r.sessionId)) continue
      const acc = sums.get(r.sessionId) ?? { sum: 0, count: 0 }
      sums.set(r.sessionId, { sum: acc.sum + r.rating, count: acc.count + 1 })
    }
  }
  return [...sums.entries()]
    .map(([sessionId, { sum, count }]) => ({ sessionId, title: titles.get(sessionId) ?? sessionId, average: sum / count, count }))
    .sort((a, b) => b.average - a.average || a.title.localeCompare(b.title, 'vi'))
}

/** Mean overall rating (1–5); 0 when there is no feedback. */
export function averageRating(feedback: readonly Feedback[]): number {
  return feedback.length === 0 ? 0 : feedback.reduce((s, f) => s + f.rating, 0) / feedback.length
}

export interface NpsBand {
  key: 'red' | 'amber' | 'green' | 'emerald'
  label: string
  /** Stroke/fill colour for charts. */
  color: string
}

/** Colour band of a rounded NPS: below 0 red, 0–29 amber, 30–70 green, above 70 emerald. */
export function npsBand(nps: number): NpsBand {
  if (nps < 0) return { key: 'red', label: 'Cần cải thiện', color: '#dc2626' }
  if (nps < 30) return { key: 'amber', label: 'Trung bình', color: '#f59e0b' }
  if (nps <= 70) return { key: 'green', label: 'Tốt', color: '#16a34a' }
  return { key: 'emerald', label: 'Xuất sắc', color: '#059669' }
}

const requiredInt = (min: number, max: number, message: string) =>
  z.number({ required_error: message, invalid_type_error: message }).int(message).min(min, message).max(max, message)

export const feedbackFormSchema = z.object({
  nps: requiredInt(0, 10, 'Vui lòng chọn điểm NPS'),
  rating: requiredInt(1, 5, 'Vui lòng chọn đánh giá chung'),
  sessionRatings: z.record(z.string(), z.number().int().min(1).max(5)),
  comment: z.string().max(COMMENT_MAX, `Nhận xét tối đa ${COMMENT_MAX} ký tự`),
})
export type FeedbackFormValues = z.infer<typeof feedbackFormSchema>

/** Api input of a validated form: only rated sessions that are in the schedule, in schedule order. */
export function toFeedbackInput(
  form: FeedbackFormValues,
  eventId: string,
  attendeeId: string,
  scheduleIds: readonly string[],
): FeedbackInput {
  const sessionRatings = scheduleIds.flatMap((sessionId) => {
    const rating = form.sessionRatings[sessionId]
    return rating === undefined ? [] : [{ sessionId, rating }]
  })
  return { eventId, attendeeId, nps: form.nps, rating: form.rating, comment: form.comment.trim(), sessionRatings }
}
