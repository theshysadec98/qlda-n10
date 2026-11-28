import { z } from 'zod'
import type { BudgetItemInput } from '@/api/types'
import {
  BUDGET_CATEGORIES, budgetCategorySchema, INCOME_SOURCES, type BudgetCategory, type BudgetItem, type Income, type IncomeSource,
} from '@/domain'
import { formatVnd } from '@/lib/domain/format'

export const CATEGORY_LABEL: Record<BudgetCategory, string> = {
  venue: 'Địa điểm',
  catering: 'Ăn uống',
  av: 'Âm thanh – Ánh sáng',
  marketing: 'Truyền thông',
  staff: 'Nhân sự',
  decor: 'Trang trí',
  iot: 'Thiết bị IoT',
  contingency: 'Dự phòng',
}

export const INCOME_SOURCE_LABEL: Record<IncomeSource, string> = {
  ticket: 'Bán vé',
  sponsor: 'Tài trợ',
  other: 'Khác',
}

/**
 * Parses a money input such as "1250000", "1.250.000", "1,250,000 ₫" into a non-negative integer.
 * Returns `null` for empty, negative, fractional or malformed text.
 */
export function parseMoney(text: string): number | null {
  const cleaned = text.replace(/[₫đĐ\s]/g, '')
  if (/^\d+$/.test(cleaned)) return Number(cleaned)
  if (/^\d{1,3}([.,]\d{3})+$/.test(cleaned)) return Number(cleaned.replace(/[.,]/g, ''))
  return null
}

/** VND with an explicit "+" for positive amounts ("+1.000 ₫"). */
export function signedVnd(n: number): string {
  return n > 0 ? `+${formatVnd(n)}` : formatVnd(n)
}

/** actual − planned (positive = over budget). */
export const itemVariance = (item: BudgetItem): number => item.actual - item.planned

/** True when the item spent more than planned. */
export const isOver = (item: BudgetItem): boolean => item.actual > item.planned

/** actual / planned in percent (not capped); 0 when nothing is planned and spent, 100 when spent without a plan. */
export function itemUsedPct(item: BudgetItem): number {
  if (item.planned === 0) return item.actual > 0 ? 100 : 0
  return (item.actual / item.planned) * 100
}

export interface CategoryTotal {
  category: BudgetCategory
  label: string
  planned: number
  actual: number
}

/** Planned vs actual per category in canonical order; categories without items are left out. */
export function categoryTotals(items: BudgetItem[]): CategoryTotal[] {
  return BUDGET_CATEGORIES.flatMap((category) => {
    const own = items.filter((i) => i.category === category)
    if (own.length === 0) return []
    return [{
      category,
      label: CATEGORY_LABEL[category],
      planned: own.reduce((sum, i) => sum + i.planned, 0),
      actual: own.reduce((sum, i) => sum + i.actual, 0),
    }]
  })
}

export interface SourceTotal {
  source: IncomeSource
  label: string
  amount: number
}

/** Income totals for every source (zero when a source has no income). */
export function incomeBySource(incomes: Income[]): SourceTotal[] {
  return INCOME_SOURCES.map((source) => ({
    source,
    label: INCOME_SOURCE_LABEL[source],
    amount: incomes.filter((i) => i.source === source).reduce((sum, i) => sum + i.amount, 0),
  }))
}

const money = (label: string) =>
  z.string().trim().refine((v) => parseMoney(v) !== null, `${label} phải là số nguyên không âm, ví dụ 1.250.000`)

/** Add/edit form: money fields stay text (so "1.250.000" is accepted) and are parsed by `toBudgetInput`. */
export const budgetFormSchema = z.object({
  category: z.string().refine((v) => budgetCategorySchema.safeParse(v).success, 'Chọn danh mục'),
  name: z.string().trim().min(1, 'Nhập tên hạng mục'),
  planned: money('Dự toán'),
  actual: money('Thực chi'),
})
export type BudgetFormValues = z.infer<typeof budgetFormSchema>

/** Form values of a new (`undefined`) or existing item. */
export function budgetFormValues(item?: BudgetItem): BudgetFormValues {
  return {
    category: item?.category ?? '',
    name: item?.name ?? '',
    planned: String(item?.planned ?? 0),
    actual: String(item?.actual ?? 0),
  }
}

/** Validated form → Api input (`id` set when editing). */
export function toBudgetInput(form: BudgetFormValues, eventId: string, id?: string): BudgetItemInput {
  return {
    ...(id ? { id } : {}),
    eventId,
    category: budgetCategorySchema.parse(form.category),
    name: form.name.trim(),
    planned: parseMoney(form.planned) ?? 0,
    actual: parseMoney(form.actual) ?? 0,
  }
}
