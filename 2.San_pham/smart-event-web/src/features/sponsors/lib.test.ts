import type { BoothVisit, SponsorBenefit, Sponsorship } from '@/domain'
import { parseCsv } from '@/lib/csv'
import { benefitProgress, groupByStage, reportCsv, tierTotals, visitsByHour } from './lib'

const ship = (over: Partial<Sponsorship> = {}): Sponsorship => ({
  id: 's1', eventId: 'e1', sponsorId: 'spn-01', tier: 'gold', amount: 100, stage: 'lead', ...over,
})
const visit = (hour: number, minute = 0): BoothVisit => ({
  id: `v${hour}-${minute}`, sponsorId: 'spn-01', attendeeId: 'a1', at: new Date(2026, 10, 23, hour, minute).toISOString(),
})
const benefit = (done: boolean, title = 'Logo'): SponsorBenefit => ({ id: title, sponsorshipId: 's1', title, done })

describe('groupByStage', () => {
  it('returns the four columns in pipeline order with their sponsorships', () => {
    const groups = groupByStage([ship({ id: 'a', stage: 'paid' }), ship({ id: 'b', stage: 'lead' }), ship({ id: 'c', stage: 'paid' })])
    expect(groups.map((g) => [g.stage, g.title, g.items.map((i) => i.id)])).toEqual([
      ['lead', 'Tiềm năng', ['b']],
      ['negotiating', 'Đang đàm phán', []],
      ['signed', 'Đã ký', []],
      ['paid', 'Đã thanh toán', ['a', 'c']],
    ])
  })
})

describe('tierTotals', () => {
  it('counts signed + paid as committed and everything as pipeline, per tier and overall', () => {
    const totals = tierTotals([
      ship({ tier: 'diamond', amount: 500, stage: 'paid' }),
      ship({ tier: 'diamond', amount: 500, stage: 'lead' }),
      ship({ tier: 'gold', amount: 250, stage: 'signed' }),
      ship({ tier: 'gold', amount: 250, stage: 'negotiating' }),
    ])
    expect(totals.tiers).toEqual([
      { tier: 'diamond', committed: 500, pipeline: 1000 },
      { tier: 'gold', committed: 250, pipeline: 500 },
      { tier: 'silver', committed: 0, pipeline: 0 },
    ])
    expect(totals.overall).toEqual({ committed: 750, pipeline: 1500 })
  })

  it('is all zero for no sponsorships', () => {
    expect(tierTotals([]).overall).toEqual({ committed: 0, pipeline: 0 })
  })
})

describe('benefitProgress', () => {
  it('rounds the done share and is 0 (not NaN) when empty', () => {
    expect(benefitProgress([benefit(true), benefit(false), benefit(false)])).toEqual({ done: 1, total: 3, percent: 33 })
    expect(benefitProgress([])).toEqual({ done: 0, total: 0, percent: 0 })
  })
})

describe('visitsByHour', () => {
  it('buckets visits by local hour into 24 slots', () => {
    const hours = visitsByHour([visit(9, 5), visit(9, 59), visit(14), visit(0, 1)])
    expect(hours).toHaveLength(24)
    expect(hours[9]).toEqual({ hour: 9, label: '09h', visits: 2 })
    expect(hours[14]?.visits).toBe(1)
    expect(hours[0]?.visits).toBe(1)
    expect(hours.reduce((sum, h) => sum + h.visits, 0)).toBe(4)
  })

  it('is all zero for no visits and ignores unparsable timestamps', () => {
    expect(visitsByHour([]).every((h) => h.visits === 0)).toBe(true)
    expect(visitsByHour([{ ...visit(1), at: 'not a date' }]).every((h) => h.visits === 0)).toBe(true)
  })
})

describe('reportCsv', () => {
  it('lists visits per hour followed by the benefits and their status', () => {
    const rows = parseCsv(reportCsv(visitsByHour([visit(10), visit(10)]), [benefit(true, 'Logo, sân khấu'), benefit(false, 'Gian hàng')]))
    expect(rows[0]).toEqual(['Giờ', 'Lượt ghé'])
    expect(rows).toContainEqual(['10h', '2'])
    expect(rows).toContainEqual(['Tổng', '2'])
    expect(rows).toContainEqual(['Quyền lợi', 'Trạng thái'])
    expect(rows).toContainEqual(['Logo, sân khấu', 'Đã thực hiện'])
    expect(rows).toContainEqual(['Gian hàng', 'Chưa thực hiện'])
  })
})
