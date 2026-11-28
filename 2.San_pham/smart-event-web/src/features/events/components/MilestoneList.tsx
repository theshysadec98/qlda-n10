import { CheckCircle2, Circle, Flag } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import type { Milestone } from '@/domain'
import { formatDate } from '@/lib/domain/format'
import { cn } from '@/lib/utils'

/** Milestones in date order (read-only: the API has no milestone mutation). */
export function MilestoneList({ milestones }: { milestones: Milestone[] }) {
  if (milestones.length === 0) {
    return <EmptyState icon={Flag} title="Chưa có mốc quan trọng" description="Sự kiện này chưa có mốc nào trong kế hoạch." />
  }
  const sorted = [...milestones].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))
  return (
    <ul className="divide-y rounded-lg border bg-white">
      {sorted.map((m) => (
        <li key={m.id} className="flex items-center gap-3 px-4 py-3 text-sm">
          {m.done ? <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-hidden /> : <Circle className="size-5 shrink-0 text-slate-400" aria-hidden />}
          <span className={cn('min-w-0 flex-1', m.done && 'text-muted-foreground line-through')}>{m.title}</span>
          <span className="sr-only">{m.done ? 'Đã hoàn thành' : 'Chưa hoàn thành'}</span>
          <span className="shrink-0 text-muted-foreground">{formatDate(m.dueAt)}</span>
        </li>
      ))}
    </ul>
  )
}
