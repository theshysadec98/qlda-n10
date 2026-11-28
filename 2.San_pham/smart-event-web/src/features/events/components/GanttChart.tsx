import { format } from 'date-fns'
import { CalendarRange } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { EmptyState } from '@/components/EmptyState'
import type { PlanTask } from '@/domain'
import { formatDate } from '@/lib/domain/format'
import { cn } from '@/lib/utils'
import { GANTT_WEEK_LABEL_FROM, TASK_COLUMNS, ganttBar, ganttRange, todayColumn } from '../lib'
import { TASK_BAR_CLASS } from '../statusMaps'

const DAY_WIDTH = '1.25rem'
const LABEL_WIDTH = '11rem'
const ROW_HEIGHT = '2.25rem'

/** Day numbers every day; for very long plans only on Mondays and the first day. */
function dayLabel(day: Date, index: number, total: number): boolean {
  return total <= GANTT_WEEK_LABEL_FROM || index === 0 || day.getDay() === 1
}

/** Gantt timeline: one CSS-grid column per day; scrolls horizontally inside its own container. */
export function GanttChart({ tasks }: { tasks: PlanTask[] }) {
  const [now] = useState(() => new Date())
  const scroller = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLDivElement>(null)
  const range = ganttRange(tasks)
  const hasToday = range !== null && todayColumn(range, now) !== null
  // Open the chart scrolled so that today is in view (the full span can be much wider than the box).
  useEffect(() => {
    const box = scroller.current
    const line = marker.current
    if (!box || !line) return
    // The label column is sticky, so centre today in what is left of the box.
    const label = box.firstElementChild?.firstElementChild
    const labelWidth = label instanceof HTMLElement ? label.offsetWidth : 0
    box.scrollLeft = Math.max(0, line.offsetLeft - labelWidth - (box.clientWidth - labelWidth) / 2)
  }, [hasToday])
  if (!range) {
    return <EmptyState icon={CalendarRange} title="Chưa có công việc để dựng timeline" description="Thêm công việc vào kế hoạch để xem tiến độ theo ngày." />
  }
  const today = todayColumn(range, now)
  const days = Array.from({ length: range.days }, (_, i) => new Date(range.start.getFullYear(), range.start.getMonth(), range.start.getDate() + i))
  const bars = tasks.flatMap((task) => {
    const bar = ganttBar(task, range)
    return bar ? [{ task, bar }] : []
  })

  return (
    <div className="space-y-3">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Chú thích">
        {TASK_COLUMNS.map((c) => (
          <li key={c.status} className="flex items-center gap-1.5">
            <span className={cn('size-2.5 rounded-sm', TASK_BAR_CLASS[c.status])} aria-hidden />
            {c.title}
          </li>
        ))}
        {today !== null && (
          <li className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-red-500" aria-hidden />Hôm nay</li>
        )}
      </ul>
      <div ref={scroller} className="max-w-full overflow-x-auto rounded-lg border bg-white" role="region" aria-label="Timeline công việc" tabIndex={0}>
        <div
          className="relative grid text-xs"
          style={{
            gridTemplateColumns: `${LABEL_WIDTH} repeat(${range.days}, ${DAY_WIDTH})`,
            gridTemplateRows: `${ROW_HEIGHT} repeat(${bars.length}, ${ROW_HEIGHT})`,
            width: `calc(${LABEL_WIDTH} + ${range.days} * ${DAY_WIDTH})`,
          }}
        >
          <div className="sticky left-0 z-10 border-b border-r bg-slate-50 px-2 py-2 font-medium">Công việc</div>
          {days.map((day, i) => (
            <div key={day.getTime()} className="flex flex-col items-center justify-center border-b border-l text-[10px] leading-tight whitespace-nowrap text-muted-foreground" style={{ gridColumn: i + 2, gridRow: 1 }}>
              {dayLabel(day, i, range.days) && <span>{format(day, 'dd')}</span>}
              {(i === 0 || day.getDate() === 1) && <span>T{format(day, 'M')}</span>}
            </div>
          ))}
          {bars.map(({ task, bar }, row) => (
            <div key={task.id} className="contents">
              <div className="sticky left-0 z-10 truncate border-b border-r bg-white px-2 py-2" style={{ gridColumn: 1, gridRow: row + 2 }} title={task.title}>
                {task.title}
              </div>
              <div className="border-b" style={{ gridColumn: `2 / span ${range.days}`, gridRow: row + 2 }} />
              <div
                className={cn('z-[1] m-1 rounded', TASK_BAR_CLASS[task.status])}
                style={{ gridColumn: `${bar.startCol + 1} / ${bar.endCol + 2}`, gridRow: row + 2 }}
                title={`${task.title}: ${formatDate(task.startAt)} – ${formatDate(task.dueAt)}`}
                role="img"
                aria-label={`${task.title}, ${formatDate(task.startAt)} đến ${formatDate(task.dueAt)}`}
              />
            </div>
          ))}
          {today !== null && (
            <div ref={marker} className="pointer-events-none z-[2] border-l-2 border-red-500" style={{ gridColumn: today + 1, gridRow: '1 / -1' }} data-testid="gantt-today" />
          )}
        </div>
      </div>
    </div>
  )
}
