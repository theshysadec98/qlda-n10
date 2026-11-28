import type { StatusMap } from '@/components/StatusBadge'
import type { ContractStatus, DeliveryStatus, TicketStatus } from '@/domain'

export const TICKET_STATUS: StatusMap<TicketStatus> = {
  valid: { label: 'Hợp lệ', tone: 'success' },
  used: { label: 'Đã check-in', tone: 'info' },
  cancelled: { label: 'Đã hủy', tone: 'danger' },
}

export const CONTRACT_STATUS: StatusMap<ContractStatus> = {
  draft: { label: 'Bản nháp', tone: 'neutral' },
  signed: { label: 'Đã ký', tone: 'info' },
  delivering: { label: 'Đang thực hiện', tone: 'warning' },
  completed: { label: 'Hoàn tất', tone: 'success' },
}

export const DELIVERY_STATUS: StatusMap<DeliveryStatus> = {
  scheduled: { label: 'Đã lên lịch', tone: 'neutral' },
  in_transit: { label: 'Đang vận chuyển', tone: 'warning' },
  delivered: { label: 'Đã giao', tone: 'success' },
  installed: { label: 'Đã lắp đặt', tone: 'success' },
}
