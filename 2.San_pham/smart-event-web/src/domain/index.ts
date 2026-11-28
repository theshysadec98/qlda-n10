import { z } from 'zod'
import { attendeeSchema } from './attendee'
import { budgetItemSchema, incomeSchema } from './budget'
import { checkInSchema } from './checkin'
import { eventSchema, milestoneSchema, planTaskSchema } from './event'
import { feedbackSchema } from './feedback'
import { deviceSchema, readingSchema, zoneSchema } from './iot'
import { roomSchema, sessionSchema, speakerSchema } from './program'
import { boothVisitSchema, sponsorBenefitSchema, sponsorSchema, sponsorshipSchema } from './sponsor'
import { shiftSchema, staffSchema } from './staff'
import { discountCodeSchema, orderSchema, ticketSchema, ticketTypeSchema } from './ticket'
import { auditLogSchema, userSchema } from './user'
import { vendorContractSchema, vendorDeliverySchema, vendorSchema } from './vendor'

export * from './common'
export * from './user'
export * from './event'
export * from './program'
export * from './attendee'
export * from './ticket'
export * from './checkin'
export * from './staff'
export * from './vendor'
export * from './sponsor'
export * from './budget'
export * from './feedback'
export * from './iot'

/** Whole persisted database (localStorage). */
export const dbSchema = z.object({
  schemaVersion: z.literal(1),
  /** Local day (yyyy-MM-dd) the demo data was seeded; its dates are relative to that day. */
  seededOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  users: z.array(userSchema),
  events: z.array(eventSchema),
  milestones: z.array(milestoneSchema),
  planTasks: z.array(planTaskSchema),
  rooms: z.array(roomSchema),
  speakers: z.array(speakerSchema),
  sessions: z.array(sessionSchema),
  attendees: z.array(attendeeSchema),
  ticketTypes: z.array(ticketTypeSchema),
  discountCodes: z.array(discountCodeSchema),
  orders: z.array(orderSchema),
  tickets: z.array(ticketSchema),
  checkIns: z.array(checkInSchema),
  staff: z.array(staffSchema),
  shifts: z.array(shiftSchema),
  vendors: z.array(vendorSchema),
  vendorContracts: z.array(vendorContractSchema),
  vendorDeliveries: z.array(vendorDeliverySchema),
  sponsors: z.array(sponsorSchema),
  sponsorships: z.array(sponsorshipSchema),
  sponsorBenefits: z.array(sponsorBenefitSchema),
  boothVisits: z.array(boothVisitSchema),
  budgetItems: z.array(budgetItemSchema),
  incomes: z.array(incomeSchema),
  feedback: z.array(feedbackSchema),
  zones: z.array(zoneSchema),
  devices: z.array(deviceSchema),
  readings: z.array(readingSchema),
  auditLogs: z.array(auditLogSchema),
})
export type Db = z.infer<typeof dbSchema>

/** A valid database with every collection empty. */
export function emptyDb(): Db {
  return {
    schemaVersion: 1,
    seededOn: '1970-01-01',
    users: [],
    events: [],
    milestones: [],
    planTasks: [],
    rooms: [],
    speakers: [],
    sessions: [],
    attendees: [],
    ticketTypes: [],
    discountCodes: [],
    orders: [],
    tickets: [],
    checkIns: [],
    staff: [],
    shifts: [],
    vendors: [],
    vendorContracts: [],
    vendorDeliveries: [],
    sponsors: [],
    sponsorships: [],
    sponsorBenefits: [],
    boothVisits: [],
    budgetItems: [],
    incomes: [],
    feedback: [],
    zones: [],
    devices: [],
    readings: [],
    auditLogs: [],
  }
}
