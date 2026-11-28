import { Keyboard, Nfc, QrCode, type LucideIcon } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import type { Attendee, CheckInMethod } from '@/domain'
import { formatTime } from '@/lib/domain/format'
import type { RecentCheckIn } from '../lib'

const METHOD_ICON: Record<CheckInMethod, { icon: LucideIcon; label: string }> = {
  qr: { icon: QrCode, label: 'Quét QR' },
  nfc: { icon: Nfc, label: 'Chạm NFC' },
  manual: { icon: Keyboard, label: 'Nhập mã' },
}

/** The most recent check-ins of the event (already limited/sorted by `recentCheckIns`). */
export function RecentList({ rows, attendees }: { rows: RecentCheckIn[]; attendees: Map<string, Attendee> }) {
  if (rows.length === 0) {
    return <EmptyState title="Chưa có lượt check-in nào" description="Các lượt check-in mới nhất sẽ hiện ở đây." />
  }
  return (
    <ul aria-label="Lượt check-in gần đây" className="divide-y rounded-xl border bg-white">
      {rows.map(({ checkIn, ticket }) => {
        const { icon: Icon, label } = METHOD_ICON[checkIn.method]
        return (
          <li key={checkIn.id} className="flex items-center gap-3 px-3 py-3">
            <Icon className="size-5 shrink-0 text-indigo-600" aria-label={label} role="img" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{attendees.get(ticket.attendeeId)?.fullName ?? ticket.code}</p>
              <p className="truncate text-xs text-muted-foreground">
                {ticket.code} · {checkIn.gate}
              </p>
            </div>
            <time dateTime={checkIn.at} className="shrink-0 text-sm tabular-nums text-slate-600">
              {formatTime(checkIn.at)}
            </time>
          </li>
        )
      })}
    </ul>
  )
}
