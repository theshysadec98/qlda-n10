import type { Attendee, Segment, Session, Shift, Staff, StaffPosition } from '@/domain'
import type { Rng } from '../rng'
import { eventRows, iso, must, pad, type Builder, type SeedCtx } from './ctx'
import { COMPANIES, DEMO, emailFor, fullName, phone } from './names'

const TRACKS = ['AI', 'Cloud', 'Bảo mật', 'Startup', 'IoT']

interface Cohort {
  eventId: string
  /** Regular attendees generated (e1 additionally gets the demo attendee). */
  n: number
  /** Registration window in days relative to today. */
  from: number
  to: number
  segments: [Segment, number][]
  interests: string[]
}

const COHORTS: Cohort[] = [
  { eventId: 'e1', n: 299, from: -60, to: -1, segments: [['standard', 70], ['vip', 10], ['student', 12], ['press', 8]], interests: TRACKS },
  { eventId: 'e2', n: 40, from: -20, to: -1, segments: [['standard', 75], ['vip', 5], ['student', 20]], interests: ['Năng lượng sạch', 'Nông nghiệp thông minh', 'Gọi vốn'] },
  { eventId: 'e3', n: 160, from: -70, to: -35, segments: [['standard', 90], ['vip', 10]], interests: ['Nhạc sống', 'Indie', 'Acoustic'] },
]

function pickSegment(rng: Rng, weights: [Segment, number][]): Segment {
  const total = weights.reduce((s, [, w]) => s + w, 0)
  let roll = rng.next() * total
  for (const [segment, w] of weights) {
    roll -= w
    if (roll < 0) return segment
  }
  return 'standard'
}

const overlaps = (a: Session, b: Session) =>
  Date.parse(a.startAt) < Date.parse(b.endAt) && Date.parse(b.startAt) < Date.parse(a.endAt)

/** Up to `max` mutually non-overlapping sessions of the event. */
function pickSchedule(rng: Rng, sessions: Session[], max: number): string[] {
  const chosen: Session[] = []
  for (let i = 0; i < max; i++) {
    const s = rng.pick(sessions)
    if (!chosen.includes(s) && !chosen.some((c) => overlaps(c, s))) chosen.push(s)
  }
  return chosen.map((s) => s.id)
}

function uniqueSample(rng: Rng, items: string[], n: number): string[] {
  const out = new Set<string>()
  while (out.size < Math.min(n, items.length)) out.add(rng.pick(items))
  return [...out]
}

function buildAttendees(rng: Rng, ctx: SeedCtx): Attendee[] {
  const out: Attendee[] = []
  for (const cohort of COHORTS) {
    const sessions = eventRows(ctx.db.sessions, cohort.eventId)
    if (cohort.eventId === 'e1') {
      out.push({
        id: DEMO.attendeeId,
        eventId: 'e1',
        fullName: DEMO.attendeeName,
        email: 'hoanganh.le@example.vn',
        phone: '0912345678',
        company: 'Nova Software',
        segment: 'standard',
        createdAt: iso(ctx.at(-14, 9)),
        interests: ['AI', 'Cloud'],
        scheduleSessionIds: ['ses-e1-01', 'ses-e1-07'],
      })
    }
    for (let i = 1; i <= cohort.n; i++) {
      const name = fullName(rng)
      out.push({
        id: `att-${cohort.eventId}-${pad(i)}`,
        eventId: cohort.eventId,
        fullName: name,
        email: emailFor(name, i),
        phone: phone(rng),
        ...(rng.next() < 0.7 ? { company: rng.pick(COMPANIES) } : {}),
        segment: pickSegment(rng, cohort.segments),
        createdAt: iso(ctx.at(rng.int(cohort.from, cohort.to), rng.int(8, 21), rng.int(0, 59))),
        interests: uniqueSample(rng, cohort.interests, rng.int(1, 3)),
        scheduleSessionIds: pickSchedule(rng, sessions, rng.int(0, 3)),
      })
    }
  }
  return out
}

const POSITIONS: StaffPosition[] = ['checkin', 'checkin', 'usher', 'usher', 'tech', 'security', 'medic', 'coordinator']
const STAFF_COUNTS: [string, number][] = [['e1', 30], ['e2', 5], ['e3', 8]]

function buildStaff(rng: Rng): Staff[] {
  return STAFF_COUNTS.flatMap(([eventId, n]) =>
    Array.from({ length: n }, (_, i): Staff => ({
      id: `st-${eventId}-${pad(i + 1, 2)}`,
      eventId,
      fullName: eventId === 'e1' && i === 0 ? DEMO.staffName : fullName(rng),
      phone: eventId === 'e1' && i === 0 ? '0987654321' : phone(rng),
      position: POSITIONS[i % POSITIONS.length] ?? 'usher',
      isVolunteer: i % 2 === 1,
    })),
  )
}

/** Local [from, to) hours of the morning, afternoon and evening shifts: together they cover 07:00–22:00. */
const SHIFT_SLOTS = [[7, 12], [12, 17], [17, 22]] as const

/**
 * Each e1 staff member works one shift per event day; members rotate over the three slots (i % 3) and the
 * zones (rotated by day), so every zone is staffed from 07:00 to 22:00 on both days whenever the demo runs.
 */
function buildShifts(rng: Rng, ctx: SeedCtx, staff: Staff[]): Shift[] {
  const zones = eventRows(ctx.db.zones, 'e1')
  const shifts: Shift[] = []
  eventRows(staff, 'e1').forEach((member, i) => {
    const [from, to] = must(SHIFT_SLOTS[i % SHIFT_SLOTS.length])
    const zoneOffset = Math.floor(i / SHIFT_SLOTS.length)
    for (const day of [0, 1]) {
      const start = ctx.at(day, from)
      const attended = start.getTime() <= ctx.now.getTime()
      const jitterMin = rng.int(0, 15) // drawn unconditionally: stream must not depend on time of day
      shifts.push({
        id: `sh-e1-${pad(i + 1, 2)}-${day + 1}`,
        staffId: member.id,
        zoneId: must(zones[(zoneOffset + day) % zones.length]).id,
        startAt: iso(start),
        endAt: iso(ctx.at(day, to)),
        ...(attended
          ? { attendedAt: iso(new Date(Math.min(ctx.now.getTime(), start.getTime() + jitterMin * 60_000))) }
          : {}),
      })
    }
  })
  return shifts
}

/** Attendees (e1 incl. demo, e2, e3), staff and shifts. Needs sessions and zones in ctx.db. */
export const buildPeople: Builder = (rng, ctx) => {
  const attendees = buildAttendees(rng, ctx)
  const staff = buildStaff(rng)
  return { attendees, staff, shifts: buildShifts(rng, ctx, staff) }
}
