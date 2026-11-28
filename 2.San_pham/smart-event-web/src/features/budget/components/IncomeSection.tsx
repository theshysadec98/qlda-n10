import { EmptyState } from '@/components/EmptyState'
import { Progress } from '@/components/ui/progress'
import type { Income } from '@/domain'
import { formatVnd } from '@/lib/domain/format'
import { INCOME_SOURCE_LABEL, incomeBySource } from '../lib'

/** Income totals by source (bar list) and the individual income entries. */
export function IncomeSection({ incomes }: { incomes: Income[] }) {
  if (incomes.length === 0) {
    return <EmptyState title="Chưa có khoản thu" description="Các khoản thu từ bán vé, tài trợ và nguồn khác sẽ hiển thị tại đây." />
  }
  const bySource = incomeBySource(incomes)
  const total = bySource.reduce((sum, s) => sum + s.amount, 0)
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ul aria-label="Tổng thu theo nguồn" className="space-y-3">
        {bySource.map((s) => {
          const pct = total === 0 ? 0 : (s.amount / total) * 100
          return (
            <li key={s.source} className="space-y-1">
              <div className="flex justify-between gap-2 text-sm">
                <span>{s.label}</span>
                <span className="font-medium">{formatVnd(s.amount)} ({Math.round(pct)}%)</span>
              </div>
              <Progress value={pct} aria-label={`Tỉ trọng ${s.label}`} className="h-2" />
            </li>
          )
        })}
      </ul>
      <ul aria-label="Danh sách khoản thu" className="divide-y rounded-xl border bg-white text-sm">
        {incomes.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <div className="min-w-0">
              <p className="truncate">{i.note || 'Không có ghi chú'}</p>
              <p className="text-xs text-muted-foreground">{INCOME_SOURCE_LABEL[i.source]}</p>
            </div>
            <span className="shrink-0 font-medium">{formatVnd(i.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
