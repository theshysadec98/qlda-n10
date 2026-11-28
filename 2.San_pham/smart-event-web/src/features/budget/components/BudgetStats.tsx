import { AlertTriangle, PiggyBank, Receipt, Scale, Wallet } from 'lucide-react'
import { StatCard } from '@/components/StatCard'
import type { BudgetSummary } from '@/lib/domain/budget'
import { formatVnd } from '@/lib/domain/format'
import { cn } from '@/lib/utils'
import { signedVnd } from '../lib'

/** Planned, actual, income, balance and the number of over-budget items. */
export function BudgetStats({ summary }: { summary: BudgetSummary }) {
  const negative = summary.balance < 0
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard label="Tổng dự toán" value={formatVnd(summary.planned)} icon={PiggyBank} />
      <StatCard label="Thực chi" value={formatVnd(summary.actual)} hint={`${Math.round(summary.usedPct)}% dự toán`} icon={Receipt} />
      <StatCard label="Tổng thu" value={formatVnd(summary.income)} icon={Wallet} />
      <StatCard
        label="Cân đối thu chi"
        value={<span data-negative={negative} className={cn(negative ? 'text-red-600' : 'text-emerald-600')}>{signedVnd(summary.balance)}</span>}
        hint={negative ? 'Thâm hụt' : 'Thặng dư'}
        icon={Scale}
      />
      <StatCard
        label="Hạng mục vượt dự toán"
        value={<span className={cn(summary.overItems.length > 0 && 'text-red-600')}>{summary.overItems.length}</span>}
        hint="Thực chi lớn hơn dự toán"
        icon={AlertTriangle}
      />
    </div>
  )
}
