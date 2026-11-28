import { EmptyState } from '@/components/EmptyState'
import type { PlanTask } from '@/domain'
import { formatDate } from '@/lib/domain/format'

/** Open plan tasks, soonest due first. */
export function UpcomingTasks({ tasks }: { tasks: PlanTask[] }) {
  if (tasks.length === 0) {
    return <EmptyState title="Không còn công việc" description="Mọi công việc trong kế hoạch đã hoàn thành." />
  }
  return (
    <ul className="divide-y">
      {tasks.map((task) => (
        <li key={task.id} className="flex items-center justify-between gap-3 py-2 text-sm">
          <span className="min-w-0 truncate">{task.title}</span>
          <span className="shrink-0 text-muted-foreground">Hạn {formatDate(task.dueAt)}</span>
        </li>
      ))}
    </ul>
  )
}
