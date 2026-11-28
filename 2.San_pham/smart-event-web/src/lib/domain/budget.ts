import type { BudgetItem, Income } from '@/domain'

export interface BudgetSummary {
  planned: number
  actual: number
  income: number
  balance: number
  /** actual / planned in percent; 0 when nothing is planned. */
  usedPct: number
  overItems: BudgetItem[]
}

/** Totals for an event's budget: balance = income - actual; overItems spent more than planned. */
export function budgetSummary(items: BudgetItem[], incomes: Income[]): BudgetSummary {
  const planned = items.reduce((sum, i) => sum + i.planned, 0)
  const actual = items.reduce((sum, i) => sum + i.actual, 0)
  const income = incomes.reduce((sum, i) => sum + i.amount, 0)
  return {
    planned,
    actual,
    income,
    balance: income - actual,
    usedPct: planned === 0 ? 0 : (actual / planned) * 100,
    overItems: items.filter((i) => i.actual > i.planned),
  }
}
