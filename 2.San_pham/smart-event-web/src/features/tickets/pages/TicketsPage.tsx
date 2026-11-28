import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { TicketsAttendee } from '../components/TicketsAttendee'
import { TicketsOrganizer } from '../components/TicketsOrganizer'

/** "Vé": management tabs for roles that manage tickets, buy-and-wallet view for attendees. */
export function TicketsPage() {
  const role = useSession((s) => s.user?.role)
  if (!role) return null
  return can(role, 'tickets', 'manage') ? <TicketsOrganizer /> : <TicketsAttendee />
}
