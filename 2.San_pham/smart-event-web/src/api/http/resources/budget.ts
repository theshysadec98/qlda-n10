import type { BudgetItem, Income } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET/PUT /budget-items`, `GET /incomes`. */
export const budget = (http: HttpClient): Api['budget'] => ({
  list: (params) => http.get<BudgetItem[]>('/budget-items', { ...params }),
  get: (id) => http.get<BudgetItem>(`/budget-items/${seg(id)}`),
  incomes: (params) => http.get<Income[]>('/incomes', { ...params }),
  upsertItem: (input) => http.put<BudgetItem>('/budget-items', input),
})
