import { z } from 'zod'
import { id, isoDate } from './common'

export const ROLES = ['admin', 'organizer', 'staff', 'attendee', 'sponsor', 'vendor'] as const
export const roleSchema = z.enum(ROLES)
export type Role = z.infer<typeof roleSchema>

export const userSchema = z.object({
  id,
  name: z.string().min(1),
  email: z.string().email(),
  role: roleSchema,
  avatarUrl: z.string().optional(),
  vendorId: id.optional(),
  sponsorId: id.optional(),
  staffId: id.optional(),
  attendeeId: id.optional(),
})
export type User = z.infer<typeof userSchema>

export const auditLogSchema = z.object({
  id,
  userId: id,
  action: z.string(),
  target: z.string(),
  at: isoDate,
})
export type AuditLog = z.infer<typeof auditLogSchema>
