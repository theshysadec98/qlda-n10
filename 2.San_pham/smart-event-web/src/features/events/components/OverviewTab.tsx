import { StatCard } from '@/components/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Event, Milestone, PlanTask } from '@/domain'
import { formatDateTime } from '@/lib/domain/format'
import { progressPct } from '../lib'

interface OverviewTabProps {
  event: Event
  milestones: Milestone[]
  tasks: PlanTask[]
}

/** Event facts plus progress of milestones and tasks (0% when there are none). */
export function OverviewTab({ event, milestones, tasks }: OverviewTabProps) {
  const milestonesDone = milestones.filter((m) => m.done).length
  const tasksDone = tasks.filter((t) => t.status === 'done').length
  const rows: [string, string][] = [
    ['Địa điểm', event.venue],
    ['Bắt đầu', formatDateTime(event.startAt)],
    ['Kết thúc', formatDateTime(event.endAt)],
    ['Sức chứa', `${event.capacity.toLocaleString('vi-VN')} người`],
  ]
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Mốc hoàn thành" value={`${milestonesDone}/${milestones.length}`} hint={`${progressPct(milestonesDone, milestones.length)}% tiến độ mốc`} />
        <StatCard label="Công việc hoàn thành" value={`${tasksDone}/${tasks.length}`} hint={`${progressPct(tasksDone, tasks.length)}% tiến độ công việc`} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Thông tin sự kiện</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="divide-y text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-2 sm:grid-cols-[10rem_1fr]">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}
