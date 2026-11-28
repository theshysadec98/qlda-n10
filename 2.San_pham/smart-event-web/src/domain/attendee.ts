import { z } from 'zod'
import { id, isoDate } from './common'

export const SEGMENTS = ['standard', 'vip', 'student', 'press'] as const
export const segmentSchema = z.enum(SEGMENTS)
export type Segment = z.infer<typeof segmentSchema>

export const attendeeSchema = z.object({
  id,
  eventId: id,
  fullName: z.string().min(1),
  email: z.string().email(),
  phone: z.string(),
  company: z.string().optional(),
  segment: segmentSchema,
  createdAt: isoDate,
  interests: z.array(z.string()),
  scheduleSessionIds: z.array(id),
})
export type Attendee = z.infer<typeof attendeeSchema>
