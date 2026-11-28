import type { Vendor, VendorContract, VendorDelivery } from '@/domain'
import { contractCounts, groupDeliveriesByDay, nextDeliveryStatus, paidPercent, starFills } from './lib'

const contract = (id: string, vendorId: string, value = 100, paid = 0): VendorContract => ({
  id, eventId: 'e1', vendorId, title: `Hợp đồng ${id}`, value, paid, status: 'signed',
})
const delivery = (id: string, contractId: string, scheduledAt: string): VendorDelivery => ({
  id, contractId, item: `Hàng ${id}`, scheduledAt, status: 'scheduled',
})

describe('nextDeliveryStatus', () => {
  it('walks scheduled → in_transit → delivered → installed and stops there', () => {
    expect(nextDeliveryStatus('scheduled')).toBe('in_transit')
    expect(nextDeliveryStatus('in_transit')).toBe('delivered')
    expect(nextDeliveryStatus('delivered')).toBe('installed')
    expect(nextDeliveryStatus('installed')).toBeNull()
  })
})

describe('paidPercent', () => {
  it('is paid / value rounded, clamped to 0..100 and 0 for a zero-value contract', () => {
    expect(paidPercent(contract('a', 'v', 200, 50))).toBe(25)
    expect(paidPercent(contract('a', 'v', 0, 0))).toBe(0)
    expect(paidPercent(contract('a', 'v', 100, 150))).toBe(100)
  })
})

describe('starFills', () => {
  it('returns five slots with full, half and empty stars', () => {
    expect(starFills(4.5)).toEqual(['full', 'full', 'full', 'full', 'half'])
    expect(starFills(3.2)).toEqual(['full', 'full', 'full', 'empty', 'empty'])
    expect(starFills(0)).toEqual(['empty', 'empty', 'empty', 'empty', 'empty'])
    expect(starFills(5)).toEqual(['full', 'full', 'full', 'full', 'full'])
  })
})

describe('contractCounts', () => {
  it('counts contracts per vendor', () => {
    const vendors = [{ id: 'v1' }, { id: 'v2' }] as Vendor[]
    const rows = contractCounts(vendors, [contract('a', 'v1'), contract('b', 'v1')])
    expect(rows.map((r) => [r.vendor.id, r.contractCount])).toEqual([['v1', 2], ['v2', 0]])
  })
})

describe('groupDeliveriesByDay', () => {
  it('groups by local day ascending, sorted by time, joined with vendor name', () => {
    const vendors = [{ id: 'v1', name: 'NCC Một' }] as Vendor[]
    const contracts = [contract('c1', 'v1')]
    const groups = groupDeliveriesByDay(
      [
        delivery('d3', 'c1', '2026-05-02T09:00:00'),
        delivery('d2', 'c1', '2026-05-01T14:00:00'),
        delivery('d1', 'c1', '2026-05-01T08:00:00'),
      ],
      contracts,
      vendors,
    )
    expect(groups.map((g) => g.day)).toEqual(['2026-05-01', '2026-05-02'])
    expect(groups[0]?.items.map((i) => i.delivery.id)).toEqual(['d1', 'd2'])
    expect(groups[0]?.items[0]?.vendorName).toBe('NCC Một')
  })

  it('returns no groups for no deliveries', () => {
    expect(groupDeliveriesByDay([], [], [])).toEqual([])
  })
})
