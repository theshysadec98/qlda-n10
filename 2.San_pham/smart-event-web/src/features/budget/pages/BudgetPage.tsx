import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import type { BudgetItem } from '@/domain'
import { budgetSummary } from '@/lib/domain/budget'
import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { BudgetChart } from '../components/BudgetChart'
import { BudgetItemDialog } from '../components/BudgetItemDialog'
import { BudgetStats } from '../components/BudgetStats'
import { BudgetTable } from '../components/BudgetTable'
import { IncomeSection } from '../components/IncomeSection'
import { useBudgetData } from '../hooks'
import { categoryTotals } from '../lib'

type Editing = { item?: BudgetItem } | null

/** "Ngân sách": planned vs actual items, income by source, chart per category and balance. */
export function BudgetPage() {
  const user = useSession((s) => s.user)
  const eventId = useSession((s) => s.eventId)
  const state = useBudgetData(eventId)
  const [editing, setEditing] = useState<Editing>(null)
  if (!user) return null
  const canManage = can(user.role, 'budget', 'manage')
  return (
    <QueryGate state={state}>
      {({ items, incomes }) => (
        <div className="space-y-6">
          <PageHeader title="Ngân sách" description="Dự toán, thực chi, nguồn thu và cân đối thu chi của sự kiện." />
          <BudgetStats summary={budgetSummary(items, incomes)} />
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Hạng mục chi</h2>
            <BudgetTable items={items} canManage={canManage} onAdd={() => setEditing({})} onEdit={(item) => setEditing({ item })} />
          </section>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Dự toán so với thực chi</h2>
            <BudgetChart totals={categoryTotals(items)} />
          </section>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Nguồn thu</h2>
            <IncomeSection incomes={incomes} />
          </section>
          {editing && <BudgetItemDialog eventId={eventId} item={editing.item} onClose={() => setEditing(null)} />}
        </div>
      )}
    </QueryGate>
  )
}
