import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

/** Label and colour for every value of a status union, e.g. `StatusMap<TicketStatus>`. */
export type StatusMap<S extends string> = Record<S, { label: string; tone: StatusTone }>

const TONE_CLASS: Record<StatusTone, string> = {
  neutral: 'border-slate-200 bg-slate-100 text-slate-700',
  info: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  danger: 'border-red-200 bg-red-50 text-red-700',
}

interface StatusBadgeProps<S extends string> {
  status: S
  /** Typed map defined next to the feature, so every status has a label at compile time. */
  map: StatusMap<S>
  className?: string
}

/** Coloured badge for a status value. */
export function StatusBadge<S extends string>({ status, map, className }: StatusBadgeProps<S>) {
  const { label, tone } = map[status]
  return (
    <Badge variant="outline" className={cn(TONE_CLASS[tone], className)}>
      {label}
    </Badge>
  )
}
