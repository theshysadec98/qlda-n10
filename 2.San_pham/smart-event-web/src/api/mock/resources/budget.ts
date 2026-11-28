import type { BudgetItem } from '@/domain'
import type { Api } from '../../types'
import { withLatency } from '../delay'
import { mutate, newId } from '../store'
import { copy, matches, read, readById } from '../util'

export const budget: Api['budget'] = {
  list: (params) => read((db) => db.budgetItems.filter((b) => matches(b, params))),
  get: (id) => readById((db) => db.budgetItems, 'khoản ngân sách', id),
  incomes: (params) => read((db) => db.incomes.filter((i) => matches(i, params))),
  upsertItem: (input, actorId) =>
    withLatency(() =>
      copy(
        mutate(
          { actorId, action: input.id ? 'Cập nhật khoản ngân sách' : 'Thêm khoản ngân sách', target: input.id ?? input.name },
          (db) => {
            if (!input.id) {
              const item: BudgetItem = { ...input, id: newId('bi', db.budgetItems) }
              db.budgetItems.push(item)
              return item
            }
            const index = db.budgetItems.findIndex((b) => b.id === input.id)
            if (index < 0) throw new Error('Không tìm thấy khoản ngân sách')
            const item: BudgetItem = { ...input, id: input.id }
            db.budgetItems[index] = item
            return item
          },
        ),
      ),
    ),
}
