import { MissingProfile } from '@/components/MissingProfile'
import { useSession } from '@/stores/session'
import { FeedbackForm } from '../components/FeedbackForm'
import { FeedbackResults } from '../components/FeedbackResults'

/** "Đánh giá": the survey form for an attendee, the results dashboard for every other role with access. */
export function FeedbackPage() {
  const user = useSession((s) => s.user)
  if (!user) return null
  if (user.role !== 'attendee') return <FeedbackResults />
  return user.attendeeId ? <FeedbackForm attendeeId={user.attendeeId} /> : <MissingProfile what="hồ sơ người tham dự" />
}
