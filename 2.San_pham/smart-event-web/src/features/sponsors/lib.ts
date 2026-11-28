import type { StatusMap } from '@/components/StatusBadge'
import { SPONSOR_STAGES, SPONSOR_TIERS } from '@/domain'
import type { BoothVisit, SponsorBenefit, SponsorStage, SponsorTier, Sponsorship } from '@/domain'
import { toCsv } from '@/lib/csv'

/** Vietnamese title of every pipeline stage. */
export const STAGE_TITLE: Record<SponsorStage, string> = {
  lead: 'Tiềm năng',
  negotiating: 'Đang đàm phán',
  signed: 'Đã ký',
  paid: 'Đã thanh toán',
}

export const TIER: StatusMap<SponsorTier> = {
  diamond: { label: 'Kim cương', tone: 'info' },
  gold: { label: 'Vàng', tone: 'warning' },
  silver: { label: 'Bạc', tone: 'neutral' },
}

/** Stages whose money counts as committed (contract signed or already paid). */
const COMMITTED: readonly SponsorStage[] = ['signed', 'paid']

export interface StageGroup {
  stage: SponsorStage
  title: string
  items: Sponsorship[]
}

/** The four Kanban columns in pipeline order. */
export function groupByStage(sponsorships: readonly Sponsorship[]): StageGroup[] {
  return SPONSOR_STAGES.map((stage) => ({
    stage,
    title: STAGE_TITLE[stage],
    items: sponsorships.filter((s) => s.stage === stage),
  }))
}

export interface Totals {
  committed: number
  pipeline: number
}

/** Money per tier and overall: `committed` = signed + paid, `pipeline` = every stage. */
export function tierTotals(sponsorships: readonly Sponsorship[]): { tiers: (Totals & { tier: SponsorTier })[]; overall: Totals } {
  const sum = (rows: readonly Sponsorship[]): Totals => ({
    committed: rows.filter((s) => COMMITTED.includes(s.stage)).reduce((total, s) => total + s.amount, 0),
    pipeline: rows.reduce((total, s) => total + s.amount, 0),
  })
  return {
    tiers: SPONSOR_TIERS.map((tier) => ({ tier, ...sum(sponsorships.filter((s) => s.tier === tier)) })),
    overall: sum(sponsorships),
  }
}

/** Delivered benefits as `done / total` with a rounded percentage (0 when there are none). */
export function benefitProgress(benefits: readonly SponsorBenefit[]): { done: number; total: number; percent: number } {
  const done = benefits.filter((b) => b.done).length
  return { done, total: benefits.length, percent: benefits.length === 0 ? 0 : Math.round((done / benefits.length) * 100) }
}

export interface HourBucket {
  hour: number
  label: string
  visits: number
}

/** Booth visits counted per local hour of day: always 24 buckets (00h–23h); invalid timestamps are skipped. */
export function visitsByHour(visits: readonly BoothVisit[]): HourBucket[] {
  const buckets = Array.from({ length: 24 }, (_, hour): HourBucket => ({ hour, label: `${String(hour).padStart(2, '0')}h`, visits: 0 }))
  for (const v of visits) {
    const hour = new Date(v.at).getHours()
    const bucket = buckets[hour]
    if (bucket) bucket.visits += 1
  }
  return buckets
}

/** CSV report for the sponsor: visits per hour (with total) and the benefit checklist. */
export function reportCsv(hours: readonly HourBucket[], benefits: readonly SponsorBenefit[]): string {
  return toCsv([
    ['Giờ', 'Lượt ghé'],
    ...hours.map((h) => [h.label, String(h.visits)]),
    ['Tổng', String(hours.reduce((sum, h) => sum + h.visits, 0))],
    [],
    ['Quyền lợi', 'Trạng thái'],
    ...benefits.map((b) => [b.title, b.done ? 'Đã thực hiện' : 'Chưa thực hiện']),
  ])
}
