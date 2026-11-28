import { z } from 'zod'
import { id, isoDate, vnd } from './common'

export const VENDOR_CATEGORIES = [
  'catering',
  'av',
  'decor',
  'printing',
  'logistics',
  'security',
] as const
export const vendorCategorySchema = z.enum(VENDOR_CATEGORIES)
export type VendorCategory = z.infer<typeof vendorCategorySchema>

export const vendorSchema = z.object({
  id,
  name: z.string().min(1),
  category: vendorCategorySchema,
  contactName: z.string(),
  phone: z.string(),
  rating: z.number().min(0).max(5),
})
export type Vendor = z.infer<typeof vendorSchema>

export const CONTRACT_STATUSES = ['draft', 'signed', 'delivering', 'completed'] as const
export const contractStatusSchema = z.enum(CONTRACT_STATUSES)
export type ContractStatus = z.infer<typeof contractStatusSchema>

export const vendorContractSchema = z.object({
  id,
  eventId: id,
  vendorId: id,
  title: z.string().min(1),
  value: vnd,
  paid: vnd,
  status: contractStatusSchema,
})
export type VendorContract = z.infer<typeof vendorContractSchema>

export const DELIVERY_STATUSES = ['scheduled', 'in_transit', 'delivered', 'installed'] as const
export const deliveryStatusSchema = z.enum(DELIVERY_STATUSES)
export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>

export const vendorDeliverySchema = z.object({
  id,
  contractId: id,
  item: z.string().min(1),
  scheduledAt: isoDate,
  status: deliveryStatusSchema,
})
export type VendorDelivery = z.infer<typeof vendorDeliverySchema>
