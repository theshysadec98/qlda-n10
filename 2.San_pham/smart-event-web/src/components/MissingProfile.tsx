import { UserX } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'

/** Shown when a role's account is not linked to its profile record (staff, attendee, sponsor, vendor). */
export function MissingProfile({ what }: { what: string }) {
  return (
    <EmptyState
      icon={UserX}
      title="Tài khoản chưa liên kết hồ sơ"
      description={`Tài khoản này chưa được gắn với ${what}, nên chưa có dữ liệu để hiển thị.`}
    />
  )
}
