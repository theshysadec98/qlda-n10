import { CalendarDays } from 'lucide-react'
import { useEffect } from 'react'
import { useEvents } from '@/app/layout/hooks'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DEFAULT_EVENT_ID, useSession } from '@/stores/session'

/** Selects the event every page is scoped to (`session.eventId`). */
export function EventSwitcher() {
  const eventId = useSession((s) => s.eventId)
  const setEvent = useSession((s) => s.setEvent)
  const events = useEvents()

  // A stale session (event deleted/reseeded) must not leave every page scoped to a missing event.
  useEffect(() => {
    if (events.data && !events.data.some((event) => event.id === eventId)) setEvent(DEFAULT_EVENT_ID)
  }, [events.data, eventId, setEvent])

  return (
    <Select value={eventId} onValueChange={setEvent} disabled={!events.data}>
      <SelectTrigger className="w-full max-w-72 min-w-0 bg-white" aria-label="Chọn sự kiện">
        <CalendarDays className="text-indigo-600" aria-hidden />
        <SelectValue placeholder="Đang tải sự kiện…" />
      </SelectTrigger>
      <SelectContent>
        {events.data?.map((event) => (
          <SelectItem key={event.id} value={event.id}>
            {event.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
