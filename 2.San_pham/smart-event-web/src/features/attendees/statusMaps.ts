import type { StatusMap } from '@/components/StatusBadge'
import type { CheckInMethod, Segment } from '@/domain'
import { TICKET_STATUS } from '@/features/tickets/statusMaps'
import type { AttendeeTicketStatus } from './lib'

export const SEGMENT: StatusMap<Segment> = {
  standard: { label: 'Tiêu chuẩn', tone: 'neutral' },
  vip: { label: 'VIP', tone: 'warning' },
  student: { label: 'Sinh viên', tone: 'info' },
  press: { label: 'Báo chí', tone: 'info' },
}

/** Ticket status of an attendee: the ticket statuses plus "no ticket". */
export const ATTENDEE_TICKET_STATUS: StatusMap<AttendeeTicketStatus> = {
  none: { label: 'Chưa có vé', tone: 'warning' },
  ...TICKET_STATUS,
}

export const CHECKIN_METHOD_LABEL: Record<CheckInMethod, string> = {
  qr: 'Quét QR',
  nfc: 'NFC (mô phỏng)',
  manual: 'Nhập tay',
}
