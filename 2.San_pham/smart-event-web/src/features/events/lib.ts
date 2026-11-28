import { differenceInCalendarDays, startOfDay } from 'date-fns'
import { z } from 'zod'
import type { Api } from '@/api'
import type { PlanTask, TaskStatus } from '@/domain'

type EventCreateInput = Parameters<Api['events']['create']>[0]
/** Kanban column titles, in board order. */
export const TASK_COLUMNS: { status: TaskStatus; title: string }[] = [
  { status: 'todo', title: 'Cần làm' },
  { status: 'doing', title: 'Đang làm' },
  { status: 'review', title: 'Đang duyệt' },
  { status: 'done', title: 'Hoàn thành' },
]

export interface TaskGroup {
  status: TaskStatus
  title: string
  tasks: PlanTask[]
}

/** Splits tasks into the four Kanban columns (always all four, in order; input order kept). */
export function groupTasksByStatus(tasks: PlanTask[]): TaskGroup[] {
  return TASK_COLUMNS.map(({ status, title }) => ({
    status,
    title,
    tasks: tasks.filter((t) => t.status === status),
  }))
}

/** `done / total` as a rounded percentage; 0 when there is nothing (never NaN). */
export function progressPct(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100)
}

/** Above this many days the Gantt header labels only weeks instead of every day. */
export const GANTT_WEEK_LABEL_FROM = 60

export interface GanttRange {
  /** Local midnight of the first day column. */
  start: Date
  /** Number of day columns. */
  days: number
}

/**
 * Day columns from the earliest task start to the latest due date (every task is covered).
 * `null` when there are no tasks.
 */
export function ganttRange(tasks: PlanTask[]): GanttRange | null {
  if (tasks.length === 0) return null
  const starts = tasks.map((t) => startOfDay(new Date(t.startAt)).getTime())
  const ends = tasks.map((t) => startOfDay(new Date(t.dueAt)).getTime())
  const first = new Date(Math.min(...starts))
  const last = new Date(Math.max(...ends, ...starts))
  return { start: first, days: differenceInCalendarDays(last, first) + 1 }
}

/** 1-based inclusive grid columns of a task bar. */
export interface GanttBar {
  startCol: number
  endCol: number
}

/** Bar of `task` in `range`, clamped to the window; `null` when the task lies entirely outside. */
export function ganttBar(task: PlanTask, range: GanttRange): GanttBar | null {
  const from = differenceInCalendarDays(new Date(task.startAt), range.start)
  const to = Math.max(differenceInCalendarDays(new Date(task.dueAt), range.start), from)
  if (to < 0 || from > range.days - 1) return null
  return { startCol: Math.max(from, 0) + 1, endCol: Math.min(to, range.days - 1) + 1 }
}

/** 1-based column of today, or `null` when today is outside the window. */
export function todayColumn(range: GanttRange, now: Date): number | null {
  const offset = differenceInCalendarDays(now, range.start)
  return offset >= 0 && offset < range.days ? offset + 1 : null
}

const END_BEFORE_START = 'Thời gian kết thúc phải sau thời gian bắt đầu'

/** Step 1 of the wizard: general information. */
export const step1Schema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên sự kiện'),
  venue: z.string().trim().min(1, 'Vui lòng nhập địa điểm'),
})

const step2Base = z.object({
  capacity: z
    .number({ invalid_type_error: 'Vui lòng nhập sức chứa' })
    .int('Sức chứa phải là số nguyên')
    .positive('Sức chứa phải lớn hơn 0'),
  startAt: z.string().min(1, 'Vui lòng chọn thời gian bắt đầu'),
  endAt: z.string().min(1, 'Vui lòng chọn thời gian kết thúc'),
})

function checkRange(value: { startAt: string; endAt: string }, ctx: z.RefinementCtx): void {
  if (!value.startAt || !value.endAt) return
  if (new Date(value.endAt).getTime() <= new Date(value.startAt).getTime()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endAt'], message: END_BEFORE_START })
  }
}

/** Step 2 of the wizard: capacity and time (`endAt` must be after `startAt`). */
export const step2Schema = step2Base.superRefine(checkRange)

/** The whole wizard, validated again on confirm. */
export const wizardSchema = step1Schema.merge(step2Base).superRefine(checkRange)
export type WizardValues = z.infer<typeof wizardSchema>

/** Form fields validated at each step (step 3 is a read-only summary). */
export const STEP_FIELDS: readonly (readonly (keyof WizardValues)[])[] = [
  ['name', 'venue'],
  ['capacity', 'startAt', 'endAt'],
  [],
]

/** Form values → API input (ISO dates, trimmed text). */
export function toEventInput(values: WizardValues): EventCreateInput {
  return {
    name: values.name.trim(),
    venue: values.venue.trim(),
    capacity: values.capacity,
    startAt: new Date(values.startAt).toISOString(),
    endAt: new Date(values.endAt).toISOString(),
  }
}

