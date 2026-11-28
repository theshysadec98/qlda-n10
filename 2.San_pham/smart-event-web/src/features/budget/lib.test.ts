import { describe, expect, it } from 'vitest'
import type { BudgetItem, Income } from '@/domain'
import {
  budgetFormSchema, categoryTotals, incomeBySource, isOver, itemUsedPct, itemVariance, parseMoney, signedVnd, toBudgetInput,
} from './lib'

const item = (id: string, category: BudgetItem['category'], planned: number, actual: number): BudgetItem => ({
  id, eventId: 'e1', category, name: id, planned, actual,
})
const income = (id: string, source: Income['source'], amount: number): Income => ({ id, eventId: 'e1', source, amount, note: '' })

describe('parseMoney', () => {
  it('reads plain and dot/comma grouped integers', () => {
    expect(parseMoney('1250000')).toBe(1_250_000)
    expect(parseMoney('1.250.000')).toBe(1_250_000)
    expect(parseMoney('1,250,000')).toBe(1_250_000)
    expect(parseMoney(' 1.250.000 ₫ ')).toBe(1_250_000)
    expect(parseMoney('0')).toBe(0)
    expect(parseMoney('999')).toBe(999)
  })

  it('rejects empty, negative, fractional and malformed input', () => {
    for (const bad of ['', '  ', '-5', '1,5', '12.34', '1.2500.000', 'abc', '1e6']) expect(parseMoney(bad)).toBeNull()
  })
})

describe('signedVnd / itemVariance / itemUsedPct / isOver', () => {
  it('signs the variance and guards division by zero', () => {
    expect(signedVnd(1_000)).toBe('+1.000 ₫')
    expect(signedVnd(-1_000)).toBe('-1.000 ₫')
    expect(signedVnd(0)).toBe('0 ₫')
    const over = item('a', 'av', 100, 150)
    expect(itemVariance(over)).toBe(50)
    expect(itemUsedPct(over)).toBe(150)
    expect(isOver(over)).toBe(true)
    expect(isOver(item('b', 'av', 100, 100))).toBe(false)
    expect(itemUsedPct(item('c', 'av', 0, 0))).toBe(0)
    expect(itemUsedPct(item('d', 'av', 0, 10))).toBe(100)
  })
})

describe('categoryTotals / incomeBySource', () => {
  it('sums per category in canonical order, skipping empty categories', () => {
    const rows = categoryTotals([item('a', 'catering', 10, 5), item('b', 'venue', 100, 120), item('c', 'catering', 20, 25)])
    expect(rows).toEqual([
      { category: 'venue', label: 'Địa điểm', planned: 100, actual: 120 },
      { category: 'catering', label: 'Ăn uống', planned: 30, actual: 30 },
    ])
    expect(categoryTotals([])).toEqual([])
  })

  it('sums all three sources, zero when absent', () => {
    expect(incomeBySource([income('a', 'ticket', 5), income('b', 'ticket', 7), income('c', 'sponsor', 3)])).toEqual([
      { source: 'ticket', label: 'Bán vé', amount: 12 },
      { source: 'sponsor', label: 'Tài trợ', amount: 3 },
      { source: 'other', label: 'Khác', amount: 0 },
    ])
  })
})

describe('budgetFormSchema / toBudgetInput', () => {
  const base = { category: 'venue', name: ' Thuê hội trường ', planned: '1.250.000', actual: '0' }

  it('parses money strings into integers and trims the name', () => {
    const parsed = budgetFormSchema.parse(base)
    expect(toBudgetInput(parsed, 'e1')).toEqual({ eventId: 'e1', category: 'venue', name: 'Thuê hội trường', planned: 1_250_000, actual: 0 })
    expect(toBudgetInput(parsed, 'e1', 'bi9').id).toBe('bi9')
  })

  it('reports invalid fields', () => {
    const result = budgetFormSchema.safeParse({ category: '', name: '', planned: '-1', actual: '1,5' })
    expect(result.success).toBe(false)
    const fields = result.success ? [] : result.error.issues.map((i) => i.path[0])
    expect(fields).toEqual(expect.arrayContaining(['category', 'name', 'planned', 'actual']))
  })
})
