import { describe, expect, it } from 'vitest'
import { computeNps } from './feedback'

describe('computeNps', () => {
  it('computes promoters minus detractors over total', () => {
    expect(computeNps([10, 9, 8, 6, 0])).toEqual({ nps: 0, promoters: 2, passives: 1, detractors: 2, total: 5 })
  })

  it('returns 0 for no scores', () => {
    expect(computeNps([]).nps).toBe(0)
  })

  it('reaches 100 when everyone is a promoter', () => {
    expect(computeNps([9, 10]).nps).toBe(100)
  })
})
