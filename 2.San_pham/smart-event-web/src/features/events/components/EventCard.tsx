import { CalendarDays, MapPin, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/StatusBadge'
import { Card, CardContent } from '@/components/ui/card'
import type { Event } from '@/domain'
import { formatDate } from '@/lib/domain/format'
import { EVENT_STATUS } from '../statusMaps'

/** Card of one event in the list; the whole card opens the event. */
export function EventCard({ event }: { event: Event }) {
  return (
    <Link to={`/events/${event.id}`} className="block rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardContent className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <h2 className="min-w-0 text-base leading-snug font-semibold text-slate-900">{event.name}</h2>
            <StatusBadge status={event.status} map={EVENT_STATUS} className="shrink-0" />
          </div>
          <dl className="space-y-1.5 text-sm text-muted-foreground">
            <div className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /><dt className="sr-only">Địa điểm</dt><dd>{event.venue}</dd></div>
            <div className="flex gap-2"><CalendarDays className="mt-0.5 size-4 shrink-0" aria-hidden /><dt className="sr-only">Thời gian</dt><dd>{formatDate(event.startAt)} – {formatDate(event.endAt)}</dd></div>
            <div className="flex gap-2"><Users className="mt-0.5 size-4 shrink-0" aria-hidden /><dt className="sr-only">Sức chứa</dt><dd>{event.capacity.toLocaleString('vi-VN')} chỗ</dd></div>
          </dl>
        </CardContent>
      </Card>
    </Link>
  )
}
