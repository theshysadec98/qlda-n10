import { z } from 'zod'
import { count, id, isoDate } from './common'

export const roomSchema = z.object({ id, eventId: id, name: z.string().min(1), capacity: count })
export type Room = z.infer<typeof roomSchema>

export const speakerSchema = z.object({
  id,
  name: z.string().min(1),
  title: z.string(),
  company: z.string(),
})
export type Speaker = z.infer<typeof speakerSchema>

export const sessionSchema = z.object({
  id,
  eventId: id,
  roomId: id,
  title: z.string().min(1),
  track: z.string(),
  startAt: isoDate,
  endAt: isoDate,
  speakerIds: z.array(id),
})
export type Session = z.infer<typeof sessionSchema>
