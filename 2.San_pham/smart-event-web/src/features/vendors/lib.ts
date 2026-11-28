import { format } from 'date-fns'
import type { StatusMap } from '@/components/StatusBadge'
import type {
  ContractStatus, DeliveryStatus, Vendor, VendorCategory, VendorContract, VendorDelivery,
} from '@/domain'

/** Vietnamese label of every vendor category. */
export const CATEGORY_LABEL: Record<VendorCategory, string> = {
  catering: 'Ăn uống',
  av: 'Âm thanh – Ánh sáng',
  decor: 'Trang trí',
  printing: 'In ấn',
  logistics: 'Vận chuyển',
  security: 'An ninh',
}

export const CONTRACT_STATUS: StatusMap<ContractStatus> = {
  draft: { label: 'Nháp', tone: 'neutral' },
  signed: { label: 'Đã ký', tone: 'info' },
  delivering: { label: 'Đang giao', tone: 'warning' },
  completed: { label: 'Hoàn tất', tone: 'success' },
}

export const DELIVERY_STATUS: StatusMap<DeliveryStatus> = {
  scheduled: { label: 'Đã lên lịch', tone: 'neutral' },
  in_transit: { label: 'Đang vận chuyển', tone: 'warning' },
  delivered: { label: 'Đã giao', tone: 'info' },
  installed: { label: 'Đã lắp đặt', tone: 'success' },
}

const DELIVERY_ORDER: readonly DeliveryStatus[] = ['scheduled', 'in_transit', 'delivered', 'installed']

/** The only status a delivery may advance to, or null once it is installed. */
export function nextDeliveryStatus(status: DeliveryStatus): DeliveryStatus | null {
  return DELIVERY_ORDER[DELIVERY_ORDER.indexOf(status) + 1] ?? null
}

/** Paid share of a contract as an integer 0..100 (0 for a zero-value contract). */
export function paidPercent(contract: Pick<VendorContract, 'value' | 'paid'>): number {
  if (contract.value <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((contract.paid / contract.value) * 100)))
}

export type StarFill = 'full' | 'half' | 'empty'

/** Five star slots for a 0..5 rating (rounded to the nearest half). */
export function starFills(rating: number): StarFill[] {
  const halves = Math.round(Math.min(5, Math.max(0, rating)) * 2)
  return Array.from({ length: 5 }, (_, i): StarFill => (halves >= (i + 1) * 2 ? 'full' : halves === i * 2 + 1 ? 'half' : 'empty'))
}

export interface VendorRow {
  vendor: Vendor
  contractCount: number
}

/** Vendors with the number of the given (current-event) contracts each has. */
export function contractCounts(vendors: Vendor[], contracts: VendorContract[]): VendorRow[] {
  return vendors.map((vendor) => ({ vendor, contractCount: contracts.filter((c) => c.vendorId === vendor.id).length }))
}

export interface DeliveryItem {
  delivery: VendorDelivery
  vendorName: string
}

export interface DeliveryDay {
  /** Local day, `yyyy-MM-dd`. */
  day: string
  items: DeliveryItem[]
}

/** Deliveries grouped by local day (ascending), each day sorted by time, with the owning vendor's name. */
export function groupDeliveriesByDay(deliveries: VendorDelivery[], contracts: VendorContract[], vendors: Vendor[]): DeliveryDay[] {
  const vendorOfContract = new Map(contracts.map((c) => [c.id, c.vendorId]))
  const nameOfVendor = new Map(vendors.map((v) => [v.id, v.name]))
  const byDay = new Map<string, DeliveryItem[]>()
  for (const delivery of [...deliveries].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))) {
    const vendorName = nameOfVendor.get(vendorOfContract.get(delivery.contractId) ?? '') ?? '—'
    const day = format(new Date(delivery.scheduledAt), 'yyyy-MM-dd')
    byDay.set(day, [...(byDay.get(day) ?? []), { delivery, vendorName }])
  }
  return [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([day, items]) => ({ day, items }))
}
