import { MissingProfile } from '@/components/MissingProfile'
import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { OrganizerSponsors } from '../components/OrganizerSponsors'
import { SponsorPortal } from '../components/SponsorPortal'

/** "Tài trợ": pipeline and benefits for managers, the own-package portal for a sponsor. */
export function SponsorsPage() {
  const user = useSession((s) => s.user)
  if (!user) return null
  if (can(user.role, 'sponsors', 'manage')) return <OrganizerSponsors />
  return user.sponsorId ? <SponsorPortal sponsorId={user.sponsorId} /> : <MissingProfile what="hồ sơ nhà tài trợ" />
}
