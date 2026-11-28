import type { StatusMap } from '@/components/StatusBadge'
import type { EventStatus, Priority, TaskStatus } from '@/domain'

export const EVENT_STATUS: StatusMap<EventStatus> = {
  draft: { label: 'Bản nháp', tone: 'neutral' },
  published: { label: 'Đã công bố', tone: 'info' },
  ongoing: { label: 'Đang diễn ra', tone: 'success' },
  ended: { label: 'Đã kết thúc', tone: 'neutral' },
}

export const PRIORITY: StatusMap<Priority> = {
  low: { label: 'Ưu tiên thấp', tone: 'neutral' },
  medium: { label: 'Ưu tiên vừa', tone: 'warning' },
  high: { label: 'Ưu tiên cao', tone: 'danger' },
}

/** Bar colour of each task status in the Gantt chart. */
export const TASK_BAR_CLASS: Record<TaskStatus, string> = {
  todo: 'bg-slate-400',
  doing: 'bg-amber-500',
  review: 'bg-indigo-500',
  done: 'bg-emerald-500',
}
