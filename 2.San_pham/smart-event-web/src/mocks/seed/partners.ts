import type {
  BoothVisit, ContractStatus, DeliveryStatus, Sponsor, SponsorBenefit, SponsorStage, SponsorTier,
  Sponsorship, Vendor, VendorCategory, VendorContract, VendorDelivery,
} from '@/domain'
import type { Rng } from '../rng'
import { eventRows, iso, pad, type Builder, type SeedCtx } from './ctx'
import { DEMO, fullName, phone } from './names'

/** [id suffix, name, category] */
const VENDORS: [string, string, VendorCategory][] = [
  ['01', 'Sonic Stage Việt Nam', 'av'], ['02', 'Hương Việt Catering', 'catering'], ['03', 'Sắc Màu Decor', 'decor'],
  ['04', 'In Nhanh Đại Phát', 'printing'], ['05', 'Vận Tải Sự Kiện Bắc Hà', 'logistics'], ['06', 'An Ninh Kim Long', 'security'],
  ['07', 'Lumen Light & Sound', 'av'], ['08', 'Bếp Sen Catering', 'catering'], ['09', 'Dựng Sân Khấu Thiên Long', 'decor'],
  ['10', 'Giao Nhận Nhanh Hà Nội', 'logistics'],
]

/** [id, eventId, vendor suffix, title, value, paid %, status, two delivery items] */
type ContractRow = [string, string, string, string, number, number, ContractStatus, [string, string]]
const CONTRACTS: ContractRow[] = [
  ['c-e1-01', 'e1', '01', 'Âm thanh ánh sáng hội trường chính', 248_000_000, 60, 'delivering', ['Hệ thống loa line array', 'Bàn mixer và micro không dây']],
  ['c-e1-02', 'e1', '02', 'Tea break hai ngày', 195_000_000, 50, 'delivering', ['Bộ tea break buổi sáng', 'Bộ tea break buổi chiều']],
  ['c-e1-03', 'e1', '03', 'Backdrop và gian hàng triển lãm', 112_000_000, 100, 'completed', ['Backdrop sân khấu chính', 'Khung gian hàng tài trợ']],
  ['c-e1-04', 'e1', '04', 'In ấn ấn phẩm và thẻ đeo', 91_000_000, 100, 'completed', ['Thẻ đeo và dây', 'Brochure chương trình']],
  ['c-e1-05', 'e1', '05', 'Vận chuyển thiết bị', 48_000_000, 50, 'delivering', ['Xe tải thiết bị âm thanh', 'Xe chở vật tư trang trí']],
  ['c-e1-06', 'e1', '06', 'Dịch vụ an ninh hai ngày', 61_000_000, 40, 'signed', ['Đội an ninh cổng chính', 'Đội an ninh khu VIP']],
  ['c-e1-07', 'e1', '07', 'Màn LED và livestream', 118_000_000, 30, 'signed', ['Màn LED P3.9', 'Thiết bị livestream đa góc máy']],
  ['c-e1-08', 'e1', '08', 'Tiệc networking tối ngày 1', 160_000_000, 20, 'signed', ['Dụng cụ bếp và bàn tiệc', 'Nguyên liệu tiệc networking']],
  ['c-e1-09', 'e1', '09', 'Dựng sân khấu và trang trí sảnh', 38_000_000, 0, 'draft', ['Khung sân khấu phụ', 'Hoa và cây trang trí sảnh']],
  ['c-e1-10', 'e1', '10', 'Giao nhận vật tư phát sinh', 22_000_000, 0, 'draft', ['Giao vật tư theo yêu cầu', 'Thu hồi thiết bị sau sự kiện']],
  ['c-e3-01', 'e3', '07', 'Âm thanh ánh sáng sân khấu', 320_000_000, 100, 'completed', ['Hệ thống loa sân khấu', 'Dàn đèn sân khấu']],
  ['c-e3-02', 'e3', '08', 'Khu ẩm thực lễ hội', 150_000_000, 100, 'completed', ['Quầy đồ ăn', 'Quầy đồ uống']],
  ['c-e3-03', 'e3', '06', 'An ninh lễ hội', 90_000_000, 100, 'completed', ['Đội an ninh cổng', 'Đội an ninh sân khấu']],
]

/**
 * Delivery schedule follows the contract: completed -> already delivered/installed (past);
 * draft/signed -> scheduled in the future; delivering -> one delivered, one in transit.
 */
function deliveryFor(ctx: SeedCtx, rng: Rng, eventId: string, status: ContractStatus, i: number): { at: Date; status: DeliveryStatus } {
  if (status === 'completed') {
    return { at: eventId === 'e1' ? ctx.at(-1, 7 + i * 4) : ctx.at(-32, 8 + i * 3), status: i === 0 ? 'installed' : 'delivered' }
  }
  if (status === 'delivering') {
    return i === 0
      ? { at: ctx.minutesAgo(rng.int(60, 600)), status: 'delivered' }
      : { at: new Date(ctx.now.getTime() + rng.int(30, 240) * 60_000), status: 'in_transit' }
  }
  return { at: ctx.at(1, 7 + i * 4), status: 'scheduled' }
}

function buildVendors(rng: Rng, ctx: SeedCtx) {
  const vendors: Vendor[] = VENDORS.map(([n, name, category]) => ({
    id: `v-${n}`, name, category,
    contactName: n === '01' ? DEMO.vendorContact : fullName(rng),
    phone: phone(rng),
    rating: Math.round((3.5 + rng.next() * 1.5) * 10) / 10,
  }))
  const vendorContracts: VendorContract[] = CONTRACTS.map(([id, eventId, v, title, value, paidPct, status]) => ({
    id, eventId, vendorId: `v-${v}`, title, value, paid: Math.round((value * paidPct) / 100), status,
  }))
  const vendorDeliveries: VendorDelivery[] = CONTRACTS.flatMap(([id, eventId, , , , , status, items]) =>
    items.map((item, i): VendorDelivery => {
      const d = deliveryFor(ctx, rng, eventId, status, i)
      return { id: `dl-${id.slice(2)}-${i + 1}`, contractId: id, item, scheduledAt: iso(d.at), status: d.status }
    }),
  )
  return { vendors, vendorContracts, vendorDeliveries }
}

/** [id suffix, name, tier]; the diamond sponsor is linked to the demo sponsor user. */
const SPONSORS: [string, string, SponsorTier][] = [
  ['01', 'TechNova Việt Nam', 'diamond'], ['02', 'Lạc Việt Cloud', 'gold'], ['03', 'Sao Mai Digital', 'gold'],
  ['04', 'CyberShield Hà Nội', 'silver'], ['05', 'Hoa Sen Payments', 'silver'], ['06', 'GreenByte Solutions', 'silver'],
]
const AMOUNT: Record<SponsorTier, number> = { diamond: 500_000_000, gold: 250_000_000, silver: 100_000_000 }
const STAGES: SponsorStage[] = ['paid', 'paid', 'signed', 'signed', 'negotiating', 'lead']
const BENEFITS: Record<SponsorTier, string[]> = {
  diamond: ['Logo trên sân khấu chính', 'Gian hàng 36 m2 tại khu triển lãm', 'Bài phát biểu khai mạc 15 phút', 'Logo trên vé và website', 'Standee tại sảnh đón tiếp'],
  gold: ['Logo trên backdrop', 'Gian hàng 18 m2', 'Logo trên website', 'Tặng 10 vé Doanh nghiệp'],
  silver: ['Logo trên website', 'Gian hàng 9 m2', 'Tặng 5 vé Standard'],
}

function buildSponsors(rng: Rng, ctx: SeedCtx) {
  const sponsors: Sponsor[] = SPONSORS.map(([n, name]) => ({
    id: `spn-${n}`, name, contactName: n === '01' ? DEMO.sponsorContact : fullName(rng),
  }))
  const sponsorships: Sponsorship[] = SPONSORS.map(([n, , tier], i) => ({
    id: `ssp-e1-${n}`, eventId: 'e1', sponsorId: `spn-${n}`, tier, amount: AMOUNT[tier], stage: STAGES[i] ?? 'lead',
  }))
  sponsorships.push(
    { id: 'ssp-e2-02', eventId: 'e2', sponsorId: 'spn-02', tier: 'gold', amount: AMOUNT.gold, stage: 'negotiating' },
    { id: 'ssp-e2-03', eventId: 'e2', sponsorId: 'spn-03', tier: 'silver', amount: AMOUNT.silver, stage: 'lead' },
  )
  const sponsorBenefits: SponsorBenefit[] = sponsorships.flatMap((s) =>
    BENEFITS[s.tier].map((title, i): SponsorBenefit => ({
      id: `sb-${s.id.slice(4)}-${i + 1}`, sponsorshipId: s.id, title, done: s.stage === 'paid' && i < 3,
    })),
  )
  const attendees = eventRows(ctx.db.attendees, 'e1')
  const active = sponsorships.filter((s) => s.eventId === 'e1' && s.stage !== 'lead')
  const boothVisits: BoothVisit[] = Array.from({ length: 90 }, (_, i) => ({
    id: `bv-${pad(i + 1)}`,
    sponsorId: i < 2 ? DEMO.sponsorId : rng.pick(active).sponsorId,
    attendeeId: i < 2 ? DEMO.attendeeId : rng.pick(attendees).id,
    at: iso(ctx.minutesAgo(rng.int(5, 400))),
  }))
  return { sponsors, sponsorships, sponsorBenefits, boothVisits }
}

/** Vendors, contracts, deliveries, sponsors, sponsorships, benefits and booth visits. */
export const buildPartners: Builder = (rng, ctx) => ({
  ...buildVendors(rng, ctx),
  ...buildSponsors(rng, ctx),
})
