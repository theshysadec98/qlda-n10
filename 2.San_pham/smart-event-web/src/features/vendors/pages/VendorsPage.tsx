import { MissingProfile } from '@/components/MissingProfile'
import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { OrganizerVendors } from '../components/OrganizerVendors'
import { VendorPortal } from '../components/VendorPortal'

/** "Nhà cung cấp": directory, contracts and deliveries for managers, the own-contracts portal for a vendor. */
export function VendorsPage() {
  const user = useSession((s) => s.user)
  if (!user) return null
  if (can(user.role, 'vendors', 'manage')) return <OrganizerVendors />
  return user.vendorId ? <VendorPortal vendorId={user.vendorId} /> : <MissingProfile what="hồ sơ nhà cung cấp" />
}
