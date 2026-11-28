import { format } from 'date-fns'
import { z } from 'zod'
import type { Room, Session, Speaker } from '@/domain'
import type { SessionInput } from '@/api/types'
import { intervalsOverlap } from '@/lib/domain/interval'
import { findSessionConflicts, type SessionConflict } from '@/lib/domain/program'

/** Tracks an organizer can pick for a session. */
export const TRACKS = ['AI', 'Cloud', 'Bảo mật', 'Startup', 'IoT'] as const

/** Height of one agenda grid row, in minutes. */
export const SLOT_MINUTES = 30

const DAY_MINUTES = 24 * 60
/** Id given to the unsaved session while previewing its conflicts. */
const DRAFT_ID = '__draft__'

const byStart = (a: Session, b: Session): number =>
  Date.parse(a.startAt) - Date.parse(b.startAt) || Date.parse(a.endAt) - Date.parse(b.endAt)

/** Local calendar day of an ISO string as `yyyy-MM-dd`. */
export function dayKey(iso: string): string {
  return format(new Date(iso), 'yyyy-MM-dd')
}

/** Distinct local days that have sessions, ascending. */
export function sessionDays(sessions: Session[]): string[] {
  return Array.from(new Set(sessions.map((s) => dayKey(s.startAt)))).sort()
}

/** Sessions starting on `day`, earliest first. */
export function sessionsOnDay(sessions: Session[], day: string): Session[] {
  return sessions.filter((s) => dayKey(s.startAt) === day).sort(byStart)
}

/** Sessions grouped by day then ordered by time. */
export function groupByDay(sessions: Session[]): { day: string; sessions: Session[] }[] {
  return sessionDays(sessions).map((day) => ({ day, sessions: sessionsOnDay(sessions, day) }))
}

/** Keeps sessions of `track`; `null` keeps all. */
export function filterByTrack(sessions: Session[], track: string | null): Session[] {
  return track === null ? sessions : sessions.filter((s) => s.track === track)
}

/** Distinct tracks used by `sessions`, in first-seen order. */
export function tracksOf(sessions: Session[]): string[] {
  return Array.from(new Set(sessions.map((s) => s.track).filter((t) => t !== '')))
}

/** Rows of the agenda grid of one day: 30-minute slots from the earliest start to the latest end. */
export interface SlotGrid {
  /** Minutes after local midnight at which row 0 starts. */
  startMinute: number
  rows: number
  /** `HH:mm` label of every row. */
  labels: string[]
}

const minuteOfDay = (iso: string): number => {
  const d = new Date(iso)
  return d.getHours() * 60 + d.getMinutes()
}

/** End minute within the start day (a session running past midnight is cut at 24:00). */
const endMinute = (s: Session): number => (dayKey(s.endAt) === dayKey(s.startAt) ? minuteOfDay(s.endAt) : DAY_MINUTES)

const label = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`

/** Slot grid covering all `sessions` of one day, or `null` when there are none. */
export function slotGrid(sessions: Session[]): SlotGrid | null {
  if (sessions.length === 0) return null
  const first = Math.min(...sessions.map((s) => minuteOfDay(s.startAt)))
  const last = Math.max(...sessions.map(endMinute))
  const startMinute = Math.floor(first / SLOT_MINUTES) * SLOT_MINUTES
  const rows = Math.max(1, Math.ceil((last - startMinute) / SLOT_MINUTES))
  return { startMinute, rows, labels: Array.from({ length: rows }, (_, i) => label(startMinute + i * SLOT_MINUTES)) }
}

/** 0-based first row and number of rows a session occupies in `grid` (at least one row). */
export function blockPlacement(session: Session, grid: SlotGrid): { row: number; span: number } {
  const row = Math.floor((minuteOfDay(session.startAt) - grid.startMinute) / SLOT_MINUTES)
  const span = Math.max(1, Math.ceil((endMinute(session) - grid.startMinute) / SLOT_MINUTES) - row)
  return { row, span }
}

/** Column key of sessions whose room is not among the event rooms. */
export const UNASSIGNED_ROOM = '__unassigned__'

/** Column a session is drawn in: its room, or {@link UNASSIGNED_ROOM} when the room is unknown. */
export function columnKey(session: Session, roomIds: readonly string[]): string {
  return roomIds.includes(session.roomId) ? session.roomId : UNASSIGNED_ROOM
}

/** Side-by-side position of a session inside its column: lane index out of the lanes of its overlap cluster. */
export interface Lane {
  lane: number
  lanes: number
}

/**
 * Lanes for sessions overlapping in time within the same column (room, or the unassigned column), so that
 * overlapping sessions are drawn next to each other instead of on top of each other. Non-overlapping → 1 lane.
 */
export function assignLanes(sessions: Session[], roomIds: readonly string[]): Map<string, Lane> {
  const result = new Map<string, Lane>()
  const columns = new Map<string, Session[]>()
  for (const s of sessions) columns.set(columnKey(s, roomIds), [...(columns.get(columnKey(s, roomIds)) ?? []), s])
  for (const column of columns.values()) {
    let cluster: { id: string; lane: number }[] = []
    let clusterEnd = -Infinity
    const laneEnds: number[] = []
    const flush = () => {
      for (const c of cluster) result.set(c.id, { lane: c.lane, lanes: laneEnds.length })
      cluster = []
      laneEnds.length = 0
    }
    for (const s of [...column].sort(byStart)) {
      if (Date.parse(s.startAt) >= clusterEnd) flush()
      let lane = laneEnds.findIndex((end) => end <= Date.parse(s.startAt))
      if (lane < 0) lane = laneEnds.length
      laneEnds[lane] = Date.parse(s.endAt)
      cluster.push({ id: s.id, lane })
      clusterEnd = Math.max(clusterEnd, Date.parse(s.endAt))
    }
    flush()
  }
  return result
}

/** Sessions of `others` overlapping `session` in time (the session itself excluded). */
export function overlappingSessions(session: Session, others: Session[]): Session[] {
  return others.filter((o) => o.id !== session.id && intervalsOverlap(o, session))
}

/**
 * Room/speaker conflicts the draft would cause or have: runs `findSessionConflicts` over the other sessions plus
 * the draft and keeps the pairs that involve it.
 */
export function draftConflicts(draft: SessionInput, sessions: Session[]): SessionConflict[] {
  const candidate: Session = { ...draft, id: draft.id ?? DRAFT_ID }
  const others = sessions.filter((s) => s.id !== candidate.id)
  return findSessionConflicts([...others, candidate]).filter((c) => c.a.id === candidate.id || c.b.id === candidate.id)
}

export interface ConflictLine {
  key: string
  kind: 'room' | 'speaker'
  /** "Trùng phòng" / "Trùng diễn giả". */
  label: string
  /** What is shared and by which sessions. */
  detail: string
}

/** Human-readable lines of conflicts, naming the room or the shared speakers. */
export function describeConflicts(conflicts: SessionConflict[], rooms: Room[], speakers: Speaker[]): ConflictLine[] {
  return conflicts.map(({ a, b, kind }) => {
    const pair = `"${a.title}" và "${b.title}"`
    if (kind === 'room') {
      const room = rooms.find((r) => r.id === a.roomId)?.name ?? 'cùng một phòng'
      return { key: `${a.id}|${b.id}|room`, kind, label: 'Trùng phòng', detail: `${room}: ${pair}` }
    }
    const shared = a.speakerIds
      .filter((id) => b.speakerIds.includes(id))
      .map((id) => speakers.find((s) => s.id === id)?.name ?? id)
    return { key: `${a.id}|${b.id}|speaker`, kind, label: 'Trùng diễn giả', detail: `${shared.join(', ')}: ${pair}` }
  })
}

const DATETIME_LOCAL = "yyyy-MM-dd'T'HH:mm"

/** ISO string → value of an `<input type="datetime-local">`. */
export function toLocalInput(iso: string): string {
  return format(new Date(iso), DATETIME_LOCAL)
}

export const sessionFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Vui lòng nhập tên phiên'),
    track: z.string().min(1, 'Vui lòng chọn track'),
    roomId: z.string().min(1, 'Vui lòng chọn phòng'),
    startAt: z.string().min(1, 'Vui lòng chọn giờ bắt đầu'),
    endAt: z.string().min(1, 'Vui lòng chọn giờ kết thúc'),
    speakerIds: z.array(z.string()),
  })
  .superRefine((v, ctx) => {
    const start = Date.parse(v.startAt)
    const end = Date.parse(v.endAt)
    if (v.startAt && Number.isNaN(start)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['startAt'], message: 'Giờ bắt đầu không hợp lệ' })
    if (v.endAt && Number.isNaN(end)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endAt'], message: 'Giờ kết thúc không hợp lệ' })
    if (end <= start) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endAt'], message: 'Giờ kết thúc phải sau giờ bắt đầu' })
  })
export type SessionFormValues = z.infer<typeof sessionFormSchema>

/** Form values for editing `session`, or for a new one on `day` (default 09:00–10:00) in `roomId`. */
export function sessionFormValues(session: Session | undefined, roomId: string, day: string): SessionFormValues {
  if (session) {
    return {
      title: session.title,
      track: session.track,
      roomId: session.roomId,
      startAt: toLocalInput(session.startAt),
      endAt: toLocalInput(session.endAt),
      speakerIds: session.speakerIds,
    }
  }
  return { title: '', track: '', roomId, startAt: `${day}T09:00`, endAt: `${day}T10:00`, speakerIds: [] }
}

/** Form values → API input (ISO dates, trimmed title); `id` present means update. */
export function toSessionInput(values: SessionFormValues, eventId: string, id?: string): SessionInput {
  return {
    ...(id ? { id } : {}),
    eventId,
    roomId: values.roomId,
    title: values.title.trim(),
    track: values.track,
    startAt: new Date(values.startAt).toISOString(),
    endAt: new Date(values.endAt).toISOString(),
    speakerIds: values.speakerIds,
  }
}
