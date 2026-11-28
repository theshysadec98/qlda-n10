import { z } from 'zod'
import { id, vnd } from './common'

export const BUDGET_CATEGORIES = [
  'venue',
  'catering',
  'av',
  'marketing',
  'staff',
  'decor',
  'iot',
  'contingency',
] as const
export const budgetCategorySchema = z.enum(BUDGET_CATEGORIES)
export type BudgetCategory = z.infer<typeof budgetCategorySchema>

export const budgetItemSchema = z.object({
  id,
  eventId: id,
  category: budgetCategorySchema,
  name: z.string().min(1),
  planned: vnd,
  actual: vnd,
})
export type BudgetItem = z.infer<typeof budgetItemSchema>

export const INCOME_SOURCES = ['ticket', 'sponsor', 'other'] as const
export const incomeSourceSchema = z.enum(INCOME_SOURCES)
export type IncomeSource = z.infer<typeof incomeSourceSchema>

export const incomeSchema = z.object({
  id,
  eventId: id,
  source: incomeSourceSchema,
  amount: vnd,
  note: z.string(),
})
export type Income = z.infer<typeof incomeSchema>
