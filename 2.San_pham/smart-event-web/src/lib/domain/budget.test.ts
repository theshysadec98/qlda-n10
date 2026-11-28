import { describe, expect, it } from 'vitest'
import type { BudgetItem, Income } from '@/domain'
import { budgetSummary } from './budget'

const item = (o: Pick<BudgetItem, 'planned' | 'actual'>): BudgetItem => ({
  id: 'b',
  eventId: 'e1',
  category: 'venue',
  name: 'x',
  ...o,
})
const income = (amount: number): Income => ({ id: 'i', eventId: 'e1', source: 'ticket', amount, note: '' })

describe('budgetSummary', () => {
  it('totals planned, actual, income and balance', () => {
    const s = budgetSummary(
      [item({ planned: 100, actual: 120 }), item({ planned: 200, actual: 50 })],
      [income(400)],
    )
    expect(s).toMatchObject({ planned: 300, actual: 170, income: 400, balance: 230 })
    expect(s.usedPct).toBeCloseTo(56.67, 2)
    expect(s.overItems).toHaveLength(1)
  })

  it('returns zeros for empty input', () => {
    expect(budgetSummary([], [])).toEqual({
      planned: 0,
      actual: 0,
      income: 0,
      balance: 0,
      usedPct: 0,
      overItems: [],
    })
  })
})
