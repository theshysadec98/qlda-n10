import type { StatusMap } from '@/components/StatusBadge'
import type { OrderStatus, TicketStatus } from '@/domain'

export const TICKET_STATUS: StatusMap<TicketStatus> = {
  valid: { label: 'Hợp lệ', tone: 'success' },
  used: { label: 'Đã sử dụng', tone: 'neutral' },
  cancelled: { label: 'Đã hủy', tone: 'danger' },
}

export const ORDER_STATUS: StatusMap<OrderStatus> = {
  paid: { label: 'Đã thanh toán', tone: 'success' },
  pending: { label: 'Chờ thanh toán', tone: 'warning' },
  refunded: { label: 'Đã hoàn tiền', tone: 'danger' },
}
