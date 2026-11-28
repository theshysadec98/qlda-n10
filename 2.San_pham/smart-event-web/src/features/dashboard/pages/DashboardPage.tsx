import type { ComponentType } from 'react'
import { PageHeader } from '@/components/PageHeader'
import type { Role } from '@/domain'
import { useSession } from '@/stores/session'
import { AdminDashboard } from '../components/AdminDashboard'
import { AttendeeDashboard } from '../components/AttendeeDashboard'
import { OrganizerDashboard } from '../components/OrganizerDashboard'
import { SponsorDashboard } from '../components/SponsorDashboard'
import { StaffDashboard } from '../components/StaffDashboard'
import { VendorDashboard } from '../components/VendorDashboard'

/** One overview per role; the `Record` makes the compiler demand an entry for every new role. */
const DASHBOARD_BY_ROLE: Record<Role, ComponentType> = {
  admin: AdminDashboard,
  organizer: OrganizerDashboard,
  staff: StaffDashboard,
  attendee: AttendeeDashboard,
  sponsor: SponsorDashboard,
  vendor: VendorDashboard,
}

/** "Tổng quan": shows the dashboard of the signed-in user's role. */
export function DashboardPage() {
  const user = useSession((s) => s.user)
  if (!user) return null
  const RoleDashboard = DASHBOARD_BY_ROLE[user.role]
  return (
    <>
      <PageHeader title="Tổng quan" description={`Xin chào, ${user.name}`} />
      <RoleDashboard />
    </>
  )
}
