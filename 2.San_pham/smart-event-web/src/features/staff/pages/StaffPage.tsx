import { MissingProfile } from '@/components/MissingProfile'
import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { MyShifts } from '../components/MyShifts'
import { OrganizerStaff } from '../components/OrganizerStaff'

/** "Nhân sự": management tabs for roles that manage staff, "Ca của tôi" for the staff member themselves. */
export function StaffPage() {
  const user = useSession((s) => s.user)
  if (!user) return null
  if (can(user.role, 'staff', 'manage')) return <OrganizerStaff />
  return user.staffId ? <MyShifts staffId={user.staffId} /> : <MissingProfile what="hồ sơ nhân sự" />
}
