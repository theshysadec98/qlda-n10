import type { PlanTask } from '@/domain'
import {
  TASK_COLUMNS,
  ganttBar,
  ganttRange,
  groupTasksByStatus,
  progressPct,
  step1Schema,
  step2Schema,
  toEventInput,
  todayColumn,
  wizardSchema,
} from './lib'

function task(over: Partial<PlanTask> & { id: string }): PlanTask {
  return {
    eventId: 'e1', title: over.id, status: 'todo', priority: 'medium',
    startAt: '2026-11-10T09:00:00+07:00', dueAt: '2026-11-12T17:00:00+07:00', ...over,
  }
}

describe('groupTasksByStatus', () => {
  it('returns the four columns in order, even when empty', () => {
    const groups = groupTasksByStatus([])
    expect(groups.map((g) => g.status)).toEqual(['todo', 'doing', 'review', 'done'])
    expect(groups.map((g) => g.title)).toEqual(['Cần làm', 'Đang làm', 'Đang duyệt', 'Hoàn thành'])
    expect(groups.every((g) => g.tasks.length === 0)).toBe(true)
    expect(TASK_COLUMNS).toHaveLength(4)
  })

  it('puts each task in its column, keeping input order', () => {
    const groups = groupTasksByStatus([
      task({ id: 'a', status: 'done' }), task({ id: 'b', status: 'todo' }), task({ id: 'c', status: 'done' }),
    ])
    expect(groups.find((g) => g.status === 'done')?.tasks.map((t) => t.id)).toEqual(['a', 'c'])
    expect(groups.find((g) => g.status === 'todo')?.tasks.map((t) => t.id)).toEqual(['b'])
  })
})

describe('progressPct', () => {
  it('rounds and never divides by zero', () => {
    expect(progressPct(0, 0)).toBe(0)
    expect(progressPct(1, 3)).toBe(33)
    expect(progressPct(5, 5)).toBe(100)
  })
})

describe('ganttRange', () => {

  it('is null without tasks', () => {
    expect(ganttRange([])).toBeNull()
  })

  it('spans from the earliest start to the latest due date, inclusive, by calendar day', () => {
    const range = ganttRange([task({ id: 'a' }), task({ id: 'b', startAt: '2026-11-11T08:00:00+07:00', dueAt: '2026-11-14T08:00:00+07:00' })])
    expect(range?.days).toBe(5)
    expect(range?.start.getDate()).toBe(10)
  })

  it('covers a long plan in full, never cutting tasks', () => {
    const long = [task({ id: 'a', startAt: '2026-08-01T09:00:00+07:00', dueAt: '2026-12-31T09:00:00+07:00' })]
    const range = ganttRange(long)
    expect(range?.days).toBe(153)
    expect(range?.start.getMonth()).toBe(7)
    expect(ganttBar(long[0]!, range!)).toEqual({ startCol: 1, endCol: 153 })
  })
})

describe('ganttBar / todayColumn', () => {
  const now = new Date('2026-11-11T10:00:00+07:00')
  const a = task({ id: 'a' })
  const b = task({ id: 'b', startAt: '2026-11-11T08:00:00+07:00', dueAt: '2026-11-14T08:00:00+07:00' })
  const range = ganttRange([a, b])!

  it('places bars on 1-based day columns, inclusive of the due day', () => {
    expect(ganttBar(a, range)).toEqual({ startCol: 1, endCol: 3 })
    expect(ganttBar(b, range)).toEqual({ startCol: 2, endCol: 5 })
  })

  it('gives a task due before it starts one column', () => {
    expect(ganttBar(task({ id: 'x', startAt: '2026-11-12T09:00:00+07:00', dueAt: '2026-11-11T09:00:00+07:00' }), range)).toEqual({ startCol: 3, endCol: 3 })
  })

  it('clamps to the window and drops tasks entirely outside it', () => {
    expect(ganttBar(task({ id: 'c', startAt: '2026-10-01T09:00:00+07:00', dueAt: '2026-11-11T09:00:00+07:00' }), range)).toEqual({ startCol: 1, endCol: 2 })
    expect(ganttBar(task({ id: 'd', startAt: '2026-12-01T09:00:00+07:00', dueAt: '2026-12-02T09:00:00+07:00' }), range)).toBeNull()
  })

  it('finds today column', () => {
    expect(todayColumn(range, now)).toBe(2)
    expect(todayColumn(range, new Date('2026-12-01T10:00:00+07:00'))).toBeNull()
  })
})

describe('wizard schemas', () => {
  const valid = {
    name: 'Vietnam Tech Summit 2027', venue: 'Hà Nội',
    capacity: 500, startAt: '2027-03-01T08:00', endAt: '2027-03-02T18:00',
  }

  it('step 1 requires name and venue', () => {
    const r = step1Schema.safeParse({ name: ' ', venue: '' })
    expect(r.success).toBe(false)
    expect(step1Schema.safeParse({ name: 'A', venue: 'B' }).success).toBe(true)
  })

  it('step 2 needs a positive integer capacity and dates', () => {
    expect(step2Schema.safeParse({ ...valid, capacity: 0 }).success).toBe(false)
    expect(step2Schema.safeParse({ ...valid, capacity: Number.NaN }).success).toBe(false)
    expect(step2Schema.safeParse({ ...valid, startAt: '' }).success).toBe(false)
    expect(step2Schema.safeParse(valid).success).toBe(true)
  })

  it('rejects an end before or equal to the start, on the endAt field', () => {
    for (const endAt of ['2027-03-01T07:00', '2027-03-01T08:00']) {
      const r = step2Schema.safeParse({ ...valid, endAt })
      expect(r.success).toBe(false)
      if (!r.success) {
        expect(r.error.issues[0]?.path).toEqual(['endAt'])
        expect(r.error.issues[0]?.message).toBe('Thời gian kết thúc phải sau thời gian bắt đầu')
      }
    }
    expect(wizardSchema.safeParse({ ...valid, endAt: '2027-02-01T08:00' }).success).toBe(false)
    expect(wizardSchema.safeParse(valid).success).toBe(true)
  })

  it('maps values to an API input with ISO dates and trimmed text', () => {
    const input = toEventInput({ ...valid, name: '  Sự kiện  ', venue: ' Hà Nội ' })
    expect(input).toEqual({
      name: 'Sự kiện', venue: 'Hà Nội', capacity: 500,
      startAt: new Date('2027-03-01T08:00').toISOString(), endAt: new Date('2027-03-02T18:00').toISOString(),
    })
  })
})
