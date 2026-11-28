import { ClipboardList, MoreVertical } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { PlanTask, TaskStatus } from '@/domain'
import { formatDate } from '@/lib/domain/format'
import { TASK_COLUMNS, groupTasksByStatus } from '../lib'
import { PRIORITY } from '../statusMaps'

interface TaskBoardProps {
  tasks: PlanTask[]
  /** Shows the move menu on each card (hidden for view-only roles). */
  canManage: boolean
  onMove: (task: PlanTask, status: TaskStatus) => void
}

function TaskCard({ task, canManage, onMove }: { task: PlanTask; canManage: boolean; onMove: TaskBoardProps['onMove'] }) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-sm font-medium text-slate-900">{task.title}</p>
          {canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="-mt-1 -mr-2 size-7 shrink-0" aria-label={`Chuyển trạng thái: ${task.title}`}>
                  <MoreVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Chuyển sang</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {TASK_COLUMNS.filter((c) => c.status !== task.status).map((c) => (
                  <DropdownMenuItem key={c.status} onSelect={() => onMove(task, c.status)}>
                    {c.title}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <StatusBadge status={task.priority} map={PRIORITY} />
          <span>Hạn {formatDate(task.dueAt)}</span>
        </div>
      </CardContent>
    </Card>
  )
}

/** Kanban board with the four task columns; cards move through a dropdown menu. */
export function TaskBoard({ tasks, canManage, onMove }: TaskBoardProps) {
  if (tasks.length === 0) {
    return <EmptyState icon={ClipboardList} title="Chưa có công việc" description="Sự kiện này chưa có công việc nào trong kế hoạch." />
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {groupTasksByStatus(tasks).map((group) => (
        <section key={group.status} aria-label={group.title} className="min-w-0 space-y-3 rounded-xl bg-slate-100/70 p-3">
          <h3 className="flex items-center justify-between text-sm font-semibold text-slate-700">
            {group.title}
            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-muted-foreground">{group.tasks.length}</span>
          </h3>
          {group.tasks.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">Không có công việc</p>
          ) : (
            group.tasks.map((task) => <TaskCard key={task.id} task={task} canManage={canManage} onMove={onMove} />)
          )}
        </section>
      ))}
    </div>
  )
}
