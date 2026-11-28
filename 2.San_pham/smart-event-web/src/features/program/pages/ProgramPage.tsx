import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { AttendeeProgram } from '../components/AttendeeProgram'
import { OrganizerProgram } from '../components/OrganizerProgram'

/** "Chương trình": the agenda editor for roles that manage the program, the attendee-style list for everyone else. */
export function ProgramPage() {
  const role = useSession((s) => s.user?.role)
  if (!role) return null
  return can(role, 'program', 'manage') ? <OrganizerProgram /> : <AttendeeProgram />
}
