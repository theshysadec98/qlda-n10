import { z } from 'zod'
import { count, id, isoDate } from './common'

export const EVENT_STATUSES = ['draft', 'published', 'ongoing', 'ended'] as const
export const eventStatusSchema = z.enum(EVENT_STATUSES)
export type EventStatus = z.infer<typeof eventStatusSchema>

export const eventSchema = z.object({
  id,
  name: z.string().min(1),
  slug: z.string().min(1),
  venue: z.string(),
  startAt: isoDate,
  endAt: isoDate,
  status: eventStatusSchema,
  capacity: count,
  coverUrl: z.string().optional(),
})
export type Event = z.infer<typeof eventSchema>

export const milestoneSchema = z.object({
  id,
  eventId: id,
  title: z.string().min(1),
  dueAt: isoDate,
  done: z.boolean(),
})
export type Milestone = z.infer<typeof milestoneSchema>

export const TASK_STATUSES = ['todo', 'doing', 'review', 'done'] as const
export const taskStatusSchema = z.enum(TASK_STATUSES)
export type TaskStatus = z.infer<typeof taskStatusSchema>

export const PRIORITIES = ['low', 'medium', 'high'] as const
export const prioritySchema = z.enum(PRIORITIES)
export type Priority = z.infer<typeof prioritySchema>

export const planTaskSchema = z.object({
  id,
  eventId: id,
  title: z.string().min(1),
  assigneeStaffId: id.optional(),
  status: taskStatusSchema,
  startAt: isoDate,
  dueAt: isoDate,
  priority: prioritySchema,
})
export type PlanTask = z.infer<typeof planTaskSchema>
