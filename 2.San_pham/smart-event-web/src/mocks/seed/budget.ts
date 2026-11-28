import type { BudgetCategory, BudgetItem, Income } from '@/domain'
import { eventRows, pad, type Builder } from './ctx'

const M = 1_000_000

/** [eventId, category, name, planned (M VND), actual (M VND)] — e1 totals 2.000 M planned; three items run over. */
type Row = [string, BudgetCategory, string, number, number]
const ROWS: Row[] = [
  ['e1', 'venue', 'Thuê hội trường chính 2 ngày', 300, 300],
  ['e1', 'venue', 'Thuê phòng breakout', 150, 142],
  ['e1', 'catering', 'Tea break 2 ngày', 180, 195],
  ['e1', 'catering', 'Tiệc networking', 220, 160],
  ['e1', 'av', 'Âm thanh ánh sáng hội trường', 220, 248],
  ['e1', 'av', 'Màn LED và livestream', 130, 118],
  ['e1', 'marketing', 'Quảng cáo số', 150, 134],
  ['e1', 'marketing', 'In ấn và ấn phẩm', 100, 91],
  ['e1', 'staff', 'Nhân sự và đồng phục', 130, 118],
  ['e1', 'staff', 'An ninh và bảo hiểm', 70, 61],
  ['e1', 'decor', 'Backdrop và gian hàng', 100, 112],
  ['e1', 'decor', 'Trang trí sảnh', 50, 38],
  ['e1', 'iot', 'Thiết bị NFC và beacon', 70, 64],
  ['e1', 'iot', 'Cảm biến người và nhiệt độ', 30, 27],
  ['e1', 'contingency', 'Quỹ dự phòng', 100, 40],
  ['e2', 'venue', 'Thuê địa điểm', 250, 125],
  ['e2', 'marketing', 'Truyền thông và quảng bá', 180, 60],
  ['e2', 'decor', 'Gian hàng startup', 150, 20],
  ['e2', 'catering', 'Tiệc networking', 120, 0],
  ['e2', 'contingency', 'Quỹ dự phòng', 60, 0],
  ['e3', 'venue', 'Thuê quảng trường', 200, 200],
  ['e3', 'av', 'Âm thanh ánh sáng sân khấu', 320, 320],
  ['e3', 'catering', 'Khu ẩm thực lễ hội', 150, 150],
  ['e3', 'staff', 'An ninh và nhân sự', 130, 118],
  ['e3', 'marketing', 'Truyền thông', 100, 108],
]

const OTHER: [string, number, string][] = [
  ['e1', 120 * M, 'Bán gian hàng triển lãm'],
  ['e2', 30 * M, 'Đặt cọc gian hàng sớm'],
  ['e3', 85 * M, 'Bán đồ lưu niệm và quầy bar'],
]

/** Budget lines plus incomes derived from paid orders and paid sponsorships. Needs orders and sponsorships. */
export const buildBudget: Builder = (_rng, ctx) => {
  const budgetItems: BudgetItem[] = ROWS.map(([eventId, category, name, planned, actual], i) => ({
    id: `bi-${eventId}-${pad(i + 1, 2)}`, eventId, category, name, planned: planned * M, actual: actual * M,
  }))
  const incomes: Income[] = []
  for (const eventId of ['e1', 'e2', 'e3']) {
    const ticket = eventRows(ctx.db.orders, eventId).filter((o) => o.status === 'paid').reduce((s, o) => s + o.total, 0)
    const sponsor = eventRows(ctx.db.sponsorships, eventId).filter((s) => s.stage === 'paid').reduce((s, x) => s + x.amount, 0)
    incomes.push({ id: `inc-${eventId}-ticket`, eventId, source: 'ticket', amount: ticket, note: 'Doanh thu bán vé' })
    if (sponsor > 0) incomes.push({ id: `inc-${eventId}-sponsor`, eventId, source: 'sponsor', amount: sponsor, note: 'Tài trợ đã thanh toán' })
    const other = OTHER.find(([e]) => e === eventId)
    if (other) incomes.push({ id: `inc-${eventId}-other`, eventId, source: 'other', amount: other[1], note: other[2] })
  }
  return { budgetItems, incomes }
}
