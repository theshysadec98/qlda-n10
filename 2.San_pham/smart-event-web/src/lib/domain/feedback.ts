export interface NpsResult {
  nps: number
  promoters: number
  passives: number
  detractors: number
  total: number
}

/** Net Promoter Score (-100..100): promoters (>=9) minus detractors (<=6) as percent of all scores; 0 when empty. */
export function computeNps(scores: number[]): NpsResult {
  const total = scores.length
  const promoters = scores.filter((s) => s >= 9).length
  const detractors = scores.filter((s) => s <= 6).length
  return {
    nps: total === 0 ? 0 : ((promoters - detractors) / total) * 100,
    promoters,
    passives: total - promoters - detractors,
    detractors,
    total,
  }
}
