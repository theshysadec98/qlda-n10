import { z } from 'zod'
import { count, id, isoDate } from './common'

/** Zone on the floor plan; x/y/w/h are percentages (0..100). */
export const zoneSchema = z.object({
  id,
  eventId: id,
  name: z.string().min(1),
  capacity: count,
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  w: z.number().min(0).max(100),
  h: z.number().min(0).max(100),
})
export type Zone = z.infer<typeof zoneSchema>

export const DEVICE_KINDS = ['people_counter', 'temp_sensor', 'nfc_gate', 'beacon'] as const
export const deviceKindSchema = z.enum(DEVICE_KINDS)
export type DeviceKind = z.infer<typeof deviceKindSchema>

export const DEVICE_STATUSES = ['online', 'offline', 'warning'] as const
export const deviceStatusSchema = z.enum(DEVICE_STATUSES)
export type DeviceStatus = z.infer<typeof deviceStatusSchema>

export const deviceSchema = z.object({
  id,
  eventId: id,
  zoneId: id,
  kind: deviceKindSchema,
  status: deviceStatusSchema,
  lastSeen: isoDate,
})
export type Device = z.infer<typeof deviceSchema>

export const readingSchema = z.object({
  deviceId: id,
  zoneId: id,
  at: isoDate,
  people: count.optional(),
  temperature: z.number().optional(),
})
export type Reading = z.infer<typeof readingSchema>
