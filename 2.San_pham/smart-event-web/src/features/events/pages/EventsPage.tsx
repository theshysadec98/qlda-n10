import { CalendarPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { EventCard } from '../components/EventCard'
import { useEventList } from '../hooks'

/** List of events as cards; organizers can start the create wizard. */
export function EventsPage() {
  const role = useSession((s) => s.user?.role)
  const canManage = role !== undefined && can(role, 'events', 'manage')
  const events = useEventList()
  const create = canManage ? (
    <Button asChild>
      <Link to="/events/new"><CalendarPlus /> Tạo sự kiện</Link>
    </Button>
  ) : undefined

  return (
    <>
      <PageHeader title="Sự kiện & Kế hoạch" description="Danh sách sự kiện, mốc quan trọng và kế hoạch công việc." actions={create} />
      {events.isError ? (
        <ErrorState error={events.error} onRetry={() => void events.refetch()} />
      ) : !events.data ? (
        <LoadingState />
      ) : events.data.length === 0 ? (
        <EmptyState title="Chưa có sự kiện" description="Tạo sự kiện đầu tiên để bắt đầu lập kế hoạch." action={create} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {events.data.map((event) => <EventCard key={event.id} event={event} />)}
        </div>
      )}
    </>
  )
}
