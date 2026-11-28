import { z } from 'zod'
import { id, isoDate } from './common'

export const STAFF_POSITIONS = [
  'checkin',
  'usher',
  'tech',
  'security',
  'medic',
  'coordinator',
] as const
export const staffPositionSchema = z.enum(STAFF_POSITIONS)
export type StaffPosition = z.infer<typeof staffPositionSchema>

export const staffSchema = z.object({
  id,
  eventId: id,
  fullName: z.string().min(1),
  phone: z.string(),
  position: staffPositionSchema,
  isVolunteer: z.boolean(),
})
export type Staff = z.infer<typeof staffSchema>

export const shiftSchema = z.object({
  id,
  staffId: id,
  zoneId: id,
  startAt: isoDate,
  endAt: isoDate,
  attendedAt: isoDate.optional(),
})
export type Shift = z.infer<typeof shiftSchema>
