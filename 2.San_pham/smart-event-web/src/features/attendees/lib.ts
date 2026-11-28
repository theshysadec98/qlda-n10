import { z } from 'zod'
import type { AttendeeImportRow } from '@/api/types'
import { SEGMENTS, type Attendee, type CheckIn, type Order, type Segment, type Ticket, type TicketStatus } from '@/domain'
import { parseCsv, toCsv } from '@/lib/csv'
import { formatDate } from '@/lib/domain/format'
import { foldText } from '@/lib/text'
import { ATTENDEE_TICKET_STATUS, SEGMENT } from './statusMaps'

export type AttendeeTicketStatus = 'none' | TicketStatus
export type TicketFilter = 'all' | AttendeeTicketStatus
export type SegmentFilter = 'all' | Segment

export interface AttendeeRow extends Attendee {
  ticketStatus: AttendeeTicketStatus
}

/** "used" wins over "valid" over "cancelled"; no ticket at all is "none". */
export function attendeeTicketStatus(tickets: readonly Ticket[]): AttendeeTicketStatus {
  for (const status of ['used', 'valid', 'cancelled'] as const) {
    if (tickets.some((t) => t.status === status)) return status
  }
  return 'none'
}

/** Attendees joined with the status of their tickets. */
export function buildRows(attendees: readonly Attendee[], tickets: readonly Ticket[]): AttendeeRow[] {
  const byAttendee = new Map<string, Ticket[]>()
  for (const t of tickets) byAttendee.set(t.attendeeId, [...(byAttendee.get(t.attendeeId) ?? []), t])
  return attendees.map((a) => ({ ...a, ticketStatus: attendeeTicketStatus(byAttendee.get(a.id) ?? []) }))
}

export function filterRows(rows: readonly AttendeeRow[], filter: { segment: SegmentFilter; ticket: TicketFilter }): AttendeeRow[] {
  return rows.filter(
    (r) => (filter.segment === 'all' || r.segment === filter.segment) && (filter.ticket === 'all' || r.ticketStatus === filter.ticket),
  )
}

export interface AttendeeDetail {
  tickets: Ticket[]
  orders: Order[]
  checkIns: CheckIn[]
}

/** Tickets, orders and check-ins (of those tickets) that belong to one attendee. */
export function attendeeDetail(
  attendeeId: string,
  data: { tickets: readonly Ticket[]; orders: readonly Order[]; checkins: readonly CheckIn[] },
): AttendeeDetail {
  const tickets = data.tickets.filter((t) => t.attendeeId === attendeeId)
  const ticketIds = new Set(tickets.map((t) => t.id))
  return {
    tickets,
    orders: data.orders.filter((o) => o.attendeeId === attendeeId),
    checkIns: data.checkins.filter((c) => ticketIds.has(c.ticketId)),
  }
}

const EXPORT_HEADER = ['Họ tên', 'Email', 'Số điện thoại', 'Công ty', 'Phân khúc', 'Trạng thái vé', 'Ngày tạo']

/** CSV of the attendee table (header + one row per attendee). */
export function attendeesToCsv(rows: readonly AttendeeRow[]): string {
  return toCsv([
    EXPORT_HEADER,
    ...rows.map((r) => [
      r.fullName, r.email, r.phone, r.company ?? '', SEGMENT[r.segment].label,
      ATTENDEE_TICKET_STATUS[r.ticketStatus].label, formatDate(r.createdAt),
    ]),
  ])
}

// ---------- CSV import ----------

type ImportField = 'fullName' | 'email' | 'phone' | 'company' | 'segment'

const HEADER_ALIASES: Record<ImportField, string[]> = {
  fullName: ['fullname', 'ho ten', 'ten', 'name'],
  email: ['email'],
  phone: ['phone', 'so dien thoai', 'dien thoai', 'sdt'],
  company: ['company', 'cong ty'],
  segment: ['segment', 'phan khuc'],
}

function resolveSegment(value: string): Segment | undefined {
  const wanted = foldText(value.trim())
  return SEGMENTS.find((s) => foldText(s) === wanted || foldText(SEGMENT[s].label) === wanted)
}

const importRowSchema = z.object({
  fullName: z.string().trim().min(1, 'Thiếu họ tên'),
  email: z.string().trim().min(1, 'Thiếu email').email('Email không hợp lệ'),
  phone: z.string().trim(),
  company: z.string().trim().transform((v) => (v === '' ? undefined : v)),
  segment: z
    .string()
    .trim()
    .transform((v, ctx): Segment => {
      if (v === '') return 'standard'
      const segment = resolveSegment(v)
      if (!segment) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Phân khúc không hợp lệ' })
      return segment ?? 'standard'
    }),
})

export interface ImportPreviewRow {
  /** Record number in the file, the header being line 1. */
  line: number
  values: Record<ImportField, string>
  errors: string[]
}

export interface ImportPreview {
  rows: ImportPreviewRow[]
  /** Rows that passed validation, ready for `api.attendees.importMany`. */
  valid: AttendeeImportRow[]
  /** Set when the file cannot be read at all (empty, or `Họ tên` / `Email` column missing). */
  headerError?: string
}

/** Parses an attendee CSV (English or Vietnamese headers) and validates every row with zod. */
export function parseAttendeeCsv(text: string): ImportPreview {
  const [header, ...records] = parseCsv(text)
  if (!header) return { rows: [], valid: [], headerError: 'Tệp trống' }
  const columns = header.map((h) => foldText(h.trim()))
  const index = (field: ImportField): number => columns.findIndex((c) => HEADER_ALIASES[field].includes(c))
  if (index('fullName') < 0 || index('email') < 0) {
    return { rows: [], valid: [], headerError: 'Thiếu cột bắt buộc: Họ tên và Email' }
  }

  const rows: ImportPreviewRow[] = []
  const valid: AttendeeImportRow[] = []
  records.forEach((record, i) => {
    const cell = (field: ImportField): string => record[index(field)] ?? ''
    const values: Record<ImportField, string> = {
      fullName: cell('fullName'), email: cell('email'), phone: cell('phone'), company: cell('company'), segment: cell('segment'),
    }
    const parsed = importRowSchema.safeParse(values)
    rows.push({ line: i + 2, values, errors: parsed.success ? [] : parsed.error.issues.map((issue) => issue.message) })
    if (parsed.success) valid.push(parsed.data)
  })
  return { rows, valid }
}
