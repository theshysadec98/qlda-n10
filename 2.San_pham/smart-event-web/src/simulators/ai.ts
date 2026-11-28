import { addDays, differenceInCalendarDays, format, startOfDay } from 'date-fns'
import type { Db, Income, Reading, Session } from '@/domain'
import { budgetSummary } from '@/lib/domain/budget'
import { computeNps } from '@/lib/domain/feedback'
import { formatDateTime, formatVnd } from '@/lib/domain/format'

/** Share of registered attendees expected to show up. */
const SHOW_UP_RATE = 0.82
/** One staff member per this many people in a zone. */
const PEOPLE_PER_STAFF = 50

const overlaps = (a: Pick<Session, 'startAt' | 'endAt'>, b: Pick<Session, 'startAt' | 'endAt'>): boolean =>
  Date.parse(a.startAt) < Date.parse(b.endAt) && Date.parse(b.startAt) < Date.parse(a.endAt)

/** Lower-case, diacritics-free text so keyword matching tolerates typing without accents. */
const fold = (text: string): string =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase()

/** Folded words of a text (letters and digits only); empty for blank text. */
const tokens = (text: string): string[] => fold(text).split(/[^a-z0-9]+/).filter((t) => t !== '')

/** Whole-token match: every word of one side is a word of the other ("AI" matches "AI/ML", never "Blockchain"). */
function sameTopic(a: string, b: string): boolean {
  const ta = tokens(a)
  const tb = tokens(b)
  if (ta.length === 0 || tb.length === 0) return false
  return ta.every((t) => tb.includes(t)) || tb.every((t) => ta.includes(t))
}

function mustFind<T extends { id: string }>(rows: T[], what: string, id: string): T {
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error(`Không tìm thấy ${what}`)
  return row
}

// ---------------------------------------------------------------- forecast

export interface ForecastPoint {
  date: string
  predicted: number
  /** Cumulative registrations so far; absent for future days. */
  actual?: number
}

/**
 * Linear regression (least squares) on cumulative daily registrations, extended to the event's start day and
 * scaled by the 0.82 show-up rate. `predicted` is expected attendance; `actual` is registrations to date.
 */
export function forecastAttendance(db: Db, eventId: string): ForecastPoint[] {
  const event = mustFind(db.events, 'sự kiện', eventId)
  const days = db.attendees
    .filter((a) => a.eventId === eventId)
    .map((a) => startOfDay(new Date(a.createdAt)))
  if (days.length === 0) return []

  const first = new Date(Math.min(...days.map((d) => d.getTime())))
  const lastObserved = differenceInCalendarDays(new Date(Math.max(...days.map((d) => d.getTime()))), first)
  const total = Math.max(lastObserved, differenceInCalendarDays(startOfDay(new Date(event.startAt)), first))

  const perDay = Array.from({ length: lastObserved + 1 }, () => 0)
  for (const d of days) perDay[differenceInCalendarDays(d, first)]! += 1
  const cumulative = perDay.reduce<number[]>((acc, n) => [...acc, (acc[acc.length - 1] ?? 0) + n], [])

  const n = cumulative.length
  const meanX = (n - 1) / 2
  const meanY = cumulative.reduce((s, y) => s + y, 0) / n
  const sxx = cumulative.reduce((s, _, i) => s + (i - meanX) ** 2, 0)
  const sxy = cumulative.reduce((s, y, i) => s + (i - meanX) * (y - meanY), 0)
  const slope = sxx === 0 ? 0 : sxy / sxx
  const intercept = meanY - slope * meanX

  return Array.from({ length: total + 1 }, (_, i) => {
    const actual = cumulative[i]
    return {
      date: format(addDays(first, i), 'yyyy-MM-dd'),
      predicted: Math.round(Math.max(0, intercept + slope * i) * SHOW_UP_RATE),
      ...(actual === undefined ? {} : { actual }),
    }
  })
}

// ---------------------------------------------------------------- recommendations

export interface SessionRecommendation {
  session: Session
  score: number
  reason: string
}

/**
 * Scores the attendee's event sessions by interests ∩ track (diacritics-insensitive whole-token match), skipping sessions
 * already in the schedule or overlapping it (or an earlier pick). Best score first, then earliest start.
 */
export function recommendSessions(db: Db, attendeeId: string, limit = 3): SessionRecommendation[] {
  const attendee = mustFind(db.attendees, 'người tham dự', attendeeId)
  const mine = db.sessions.filter((s) => attendee.scheduleSessionIds.includes(s.id))
  const scored = db.sessions
    .filter((s) => s.eventId === attendee.eventId && !attendee.scheduleSessionIds.includes(s.id))
    .map((session) => {
      const matched = attendee.interests.filter((interest) => sameTopic(interest, session.track))
      return { session, matched }
    })
    .filter(({ matched }) => matched.length > 0)
    .sort((a, b) => b.matched.length - a.matched.length || Date.parse(a.session.startAt) - Date.parse(b.session.startAt))

  const picked: SessionRecommendation[] = []
  for (const { session, matched } of scored) {
    if (picked.length >= limit) break
    if (mine.some((m) => overlaps(m, session)) || picked.some((p) => overlaps(p.session, session))) continue
    picked.push({ session, score: matched.length, reason: `Khớp sở thích "${matched.join('", "')}" · chủ đề ${session.track}` })
  }
  return picked
}

// ---------------------------------------------------------------- staffing

export interface StaffingSuggestion {
  zoneId: string
  current: number
  suggested: number
  reason: string
}

/** Latest people reading per zone (by `at`), restricted to `zoneIds`. */
function latestPeople(readings: Reading[], zoneIds: Set<string>): Map<string, Reading> {
  const latest = new Map<string, Reading>()
  for (const r of readings) {
    if (r.people === undefined || !zoneIds.has(r.zoneId)) continue
    const prev = latest.get(r.zoneId)
    if (!prev || Date.parse(r.at) > Date.parse(prev.at)) latest.set(r.zoneId, r)
  }
  return latest
}

/** One staff member per 50 people in a zone; returns only zones with fewer staff on shift than needed. */
export function suggestStaffing(db: Db, eventId: string, readings: Reading[]): StaffingSuggestion[] {
  const zones = db.zones.filter((z) => z.eventId === eventId)
  const eventStaff = new Set(db.staff.filter((s) => s.eventId === eventId).map((s) => s.id))
  const latest = latestPeople(readings, new Set(zones.map((z) => z.id)))
  const result: StaffingSuggestion[] = []
  for (const zone of zones) {
    const reading = latest.get(zone.id)
    if (!reading) continue
    const people = reading.people ?? 0
    const at = Date.parse(reading.at)
    const onShift = new Set(
      db.shifts
        .filter((s) => s.zoneId === zone.id && eventStaff.has(s.staffId) && Date.parse(s.startAt) <= at && at < Date.parse(s.endAt))
        .map((s) => s.staffId),
    )
    const suggested = Math.ceil(people / PEOPLE_PER_STAFF)
    if (onShift.size >= suggested) continue
    result.push({
      zoneId: zone.id,
      current: onShift.size,
      suggested,
      reason: `${zone.name}: ${people} người, cần ${suggested} nhân sự (1 người/${PEOPLE_PER_STAFF}), hiện có ${onShift.size}`,
    })
  }
  return result
}

// ---------------------------------------------------------------- feedback

export interface FeedbackSummary {
  positives: string[]
  negatives: string[]
  topics: { topic: string; count: number; sentiment: 'pos' | 'neg' }[]
  summary: string
}

/** [display topic, keywords (lower-case, with accents)] */
const TOPIC_KEYWORDS: [string, string[]][] = [
  ['Âm thanh', ['âm thanh']],
  ['Xếp hàng', ['xếp hàng']],
  ['Đồ ăn', ['đồ ăn']],
  ['Diễn giả', ['diễn giả']],
  ['Wifi', ['wifi']],
  ['Gửi xe', ['để xe', 'gửi xe']],
]

/** Keyword-dictionary summary of an event's feedback; sentiment per comment comes from its star rating (>=4 pos, <=3 neg). */
export function summarizeFeedback(db: Db, eventId: string): FeedbackSummary {
  const rows = db.feedback.filter((f) => f.eventId === eventId)
  const tally = TOPIC_KEYWORDS.map(([topic, words]) => {
    let pos = 0
    let neg = 0
    for (const f of rows) {
      if (!words.some((w) => f.comment.toLowerCase().includes(w))) continue
      if (f.rating >= 4) pos++
      else neg++
    }
    return { topic, pos, neg }
  }).filter((t) => t.pos + t.neg > 0)

  const topics = tally
    .map((t) => ({ topic: t.topic, count: t.pos + t.neg, sentiment: (t.pos >= t.neg ? 'pos' : 'neg') as 'pos' | 'neg' }))
    .sort((a, b) => b.count - a.count)
  const positives = [...tally].filter((t) => t.pos > 0).sort((a, b) => b.pos - a.pos).map((t) => `${t.topic}: ${t.pos} lượt khen`)
  const negatives = [...tally].filter((t) => t.neg > 0).sort((a, b) => b.neg - a.neg).map((t) => `${t.topic}: ${t.neg} lượt phàn nàn`)

  if (rows.length === 0) return { positives, negatives, topics, summary: 'Chưa có phản hồi nào để tổng hợp.' }
  const { nps } = computeNps(rows.map((f) => f.nps))
  const avg = rows.reduce((s, f) => s + f.rating, 0) / rows.length
  const topPos = topics.find((t) => t.sentiment === 'pos')
  const topNeg = topics.find((t) => t.sentiment === 'neg')
  const parts = [`${rows.length} phản hồi, NPS ${Math.round(nps)}, điểm trung bình ${avg.toFixed(1)}/5.`]
  if (topPos) parts.push(`Được khen nhiều nhất: ${topPos.topic.toLowerCase()}.`)
  if (topNeg) parts.push(`Cần cải thiện: ${topNeg.topic.toLowerCase()}.`)
  return { positives, negatives, topics, summary: parts.join(' ') }
}

// ---------------------------------------------------------------- chat

const SAMPLE_QUESTIONS = ['Có bao nhiêu người tham dự?', 'Doanh thu hiện tại là bao nhiêu?', 'Ngân sách đã dùng bao nhiêu?', 'Phiên tiếp theo là gì?', 'Tình hình check-in thế nào?']

/**
 * Keyword intent matching over the db: check-in (checked first, so "bao nhiêu người đã check-in" is a check-in question), people count, revenue, budget, next session.
 * `now` is only used to find the next session. Unknown questions get sample questions back.
 */
export function chat(db: Db, eventId: string, question: string, now: Date = new Date()): string {
  const event = mustFind(db.events, 'sự kiện', eventId)
  const q = fold(question)
  const has = (...words: string[]): boolean => words.some((w) => q.includes(w))

  if (has('check-in', 'checkin', 'check in', 'diem danh')) {
    const checkedIn = db.checkIns.filter((c) => c.eventId === eventId).length
    const issued = db.tickets.filter((t) => t.eventId === eventId && t.status !== 'cancelled').length
    const rate = issued === 0 ? 0 : Math.round((checkedIn / issued) * 100)
    return `Đã check-in ${checkedIn}/${issued} vé (${rate}%).`
  }
  if (has('bao nhieu nguoi', 'so nguoi', 'nguoi tham du')) {
    const people = db.attendees.filter((a) => a.eventId === eventId).length
    return `${event.name} hiện có ${people} người đăng ký tham dự.`
  }
  if (has('doanh thu', 'tong thu')) {
    const by = (source: Income['source']): number =>
      db.incomes.filter((i) => i.eventId === eventId && i.source === source).reduce((sum, i) => sum + i.amount, 0)
    const [ticket, sponsor, other] = [by('ticket'), by('sponsor'), by('other')]
    const parts = [`vé: ${formatVnd(ticket)}`, `tài trợ: ${formatVnd(sponsor)}`, ...(other > 0 ? [`khác: ${formatVnd(other)}`] : [])]
    return `Tổng thu hiện tại của ${event.name} là ${formatVnd(ticket + sponsor + other)} (${parts.join(', ')}).`
  }
  if (has('ngan sach')) {
    const s = budgetSummary(db.budgetItems.filter((b) => b.eventId === eventId), db.incomes.filter((i) => i.eventId === eventId))
    return `Ngân sách đã dùng ${Math.round(s.usedPct)}%: chi thực tế ${formatVnd(s.actual)} trên dự toán ${formatVnd(s.planned)}.`
  }
  if (has('phien tiep theo', 'phien ke tiep', 'phien sap toi')) {
    const next = db.sessions
      .filter((s) => s.eventId === eventId && Date.parse(s.startAt) > now.getTime())
      .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))[0]
    if (!next) return 'Không còn phiên nào sắp diễn ra.'
    const room = db.rooms.find((r) => r.id === next.roomId)
    return `Phiên tiếp theo: "${next.title}" lúc ${formatDateTime(next.startAt)}${room ? ` tại ${room.name}` : ''}.`
  }
  return `Mình chưa hiểu câu hỏi. Bạn thử hỏi: ${SAMPLE_QUESTIONS.map((s) => `"${s}"`).join(', ')}`
}
