import { z } from 'zod'
import { id, isoDate } from './common'

export const CHECKIN_METHODS = ['qr', 'nfc', 'manual'] as const
export const checkInMethodSchema = z.enum(CHECKIN_METHODS)
export type CheckInMethod = z.infer<typeof checkInMethodSchema>

export const checkInSchema = z.object({
  id,
  ticketId: id,
  eventId: id,
  method: checkInMethodSchema,
  gate: z.string(),
  staffId: id,
  at: isoDate,
})
export type CheckIn = z.infer<typeof checkInSchema>
