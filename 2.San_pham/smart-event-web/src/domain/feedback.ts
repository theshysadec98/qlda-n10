import { z } from 'zod'
import { id, isoDate } from './common'

export const feedbackSchema = z.object({
  id,
  eventId: id,
  attendeeId: id,
  nps: z.number().int().min(0).max(10),
  rating: z.number().int().min(1).max(5),
  comment: z.string(),
  sessionRatings: z.array(z.object({ sessionId: id, rating: z.number().int().min(1).max(5) })),
  createdAt: isoDate,
})
export type Feedback = z.infer<typeof feedbackSchema>
