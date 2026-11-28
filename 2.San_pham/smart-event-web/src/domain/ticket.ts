import { z } from 'zod'
import { count, id, isoDate, vnd } from './common'

export const ticketTypeSchema = z.object({
  id,
  eventId: id,
  name: z.string().min(1),
  price: vnd,
  quota: count,
  sold: count,
  salesStart: isoDate,
  salesEnd: isoDate,
})
export type TicketType = z.infer<typeof ticketTypeSchema>

export const discountCodeSchema = z.object({
  id,
  eventId: id,
  code: z.string().min(1),
  percent: z.number().min(0).max(100),
  usageLimit: count,
  used: count,
})
export type DiscountCode = z.infer<typeof discountCodeSchema>

export const ORDER_STATUSES = ['paid', 'pending', 'refunded'] as const
export const orderStatusSchema = z.enum(ORDER_STATUSES)
export type OrderStatus = z.infer<typeof orderStatusSchema>

export const orderItemSchema = z.object({
  ticketTypeId: id,
  qty: z.number().int().positive(),
  unitPrice: vnd,
})
export type OrderItem = z.infer<typeof orderItemSchema>

export const orderSchema = z.object({
  id,
  eventId: id,
  attendeeId: id,
  items: z.array(orderItemSchema),
  discountCode: z.string().optional(),
  total: vnd,
  status: orderStatusSchema,
  createdAt: isoDate,
})
export type Order = z.infer<typeof orderSchema>

export const TICKET_STATUSES = ['valid', 'used', 'cancelled'] as const
export const ticketStatusSchema = z.enum(TICKET_STATUSES)
export type TicketStatus = z.infer<typeof ticketStatusSchema>

export const ticketSchema = z.object({
  id,
  code: z.string().min(1),
  eventId: id,
  ticketTypeId: id,
  attendeeId: id,
  orderId: id,
  status: ticketStatusSchema,
  nfcUid: z.string().optional(),
})
export type Ticket = z.infer<typeof ticketSchema>
