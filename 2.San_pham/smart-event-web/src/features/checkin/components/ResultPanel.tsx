import { CircleCheck, CircleX } from 'lucide-react'
import type { CheckIn } from '@/domain'
import { CHECKIN_REASON_LABEL } from '@/lib/domain/checkin'
import { formatTime } from '@/lib/domain/format'
import { cn } from '@/lib/utils'
import type { CheckInOutcome } from '../hooks'

interface ResultPanelProps {
  outcome: CheckInOutcome
  attendeeName?: string
  typeName?: string
  /** Earlier check-in of the same ticket, used to explain an "already used" result. */
  previous?: CheckIn
}

/** Full-width green/red result of the last check-in attempt. */
export function ResultPanel({ outcome, attendeeName, typeName, previous }: ResultPanelProps) {
  const { result } = outcome
  const Icon = result.ok ? CircleCheck : CircleX
  const title = result.ok ? 'Check-in thành công' : CHECKIN_REASON_LABEL[result.reason]
  const at = result.ok ? result.checkIn?.at : undefined
  const unknownCode = !result.ok && !result.ticket && outcome.code.trim() !== ''
  return (
    <div
      role="status"
      data-testid="checkin-result"
      data-result={result.ok ? 'ok' : 'fail'}
      className={cn(
        'flex w-full animate-in fade-in zoom-in-95 flex-col items-center gap-2 rounded-2xl px-4 py-6 text-center text-white shadow-lg duration-200',
        result.ok ? 'bg-emerald-600' : 'bg-red-600',
      )}
    >
      <Icon className="size-16" aria-hidden />
      <p className="text-2xl font-bold leading-tight">{title}</p>
      {attendeeName && <p className="break-words text-xl font-semibold">{attendeeName}</p>}
      <div className="space-y-0.5 text-sm text-white/90">
        {typeName && <p>Loại vé: {typeName}</p>}
        {unknownCode && <p className="break-all">Mã: {outcome.code}</p>}
        {result.ok && (
          <p>
            {at ? `${formatTime(at)} · ` : ''}
            {outcome.gate}
          </p>
        )}
        {!result.ok && result.reason === 'already_used' && previous && (
          <p>
            Đã check-in lúc {formatTime(previous.at)} tại {previous.gate}
          </p>
        )}
      </div>
    </div>
  )
}
