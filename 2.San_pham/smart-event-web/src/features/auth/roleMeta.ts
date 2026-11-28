import {
  BadgeCheck,
  ClipboardList,
  Handshake,
  ShieldCheck,
  Truck,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/domain'

/** Icon and one-line description of each role (from spec §5.1), for the login cards and role switcher. */
export const ROLE_META: Record<Role, { icon: LucideIcon; description: string }> = {
  admin: {
    icon: ShieldCheck,
    description: 'Quản lý người dùng, phân quyền, thiết bị IoT/NFC và xem nhật ký hệ thống.',
  },
  organizer: {
    icon: ClipboardList,
    description:
      'Lập kế hoạch sự kiện, chương trình, vé, nhân sự, đối tác, ngân sách; xem phân tích và AI.',
  },
  staff: {
    icon: BadgeCheck,
    description: 'Xem ca làm, nhiệm vụ; check-in khách bằng QR hoặc chạm NFC (mô phỏng).',
  },
  attendee: {
    icon: UserRound,
    description: 'Mua vé, nhận vé QR, xây lịch cá nhân theo gợi ý AI và gửi đánh giá.',
  },
  sponsor: {
    icon: Handshake,
    description: 'Theo dõi gói tài trợ, tiến độ quyền lợi và lượt ghé gian hàng.',
  },
  vendor: {
    icon: Truck,
    description: 'Xem hợp đồng, đơn hàng, lịch giao/lắp đặt và cập nhật trạng thái.',
  },
}
