import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '@/components/EmptyState'
import { formatVnd, formatVndShort } from '@/lib/domain/format'
import type { CategoryTotal } from '../lib'

/** Grouped bars: planned vs actual per category. */
export function BudgetChart({ totals }: { totals: CategoryTotal[] }) {
  if (totals.length === 0) {
    return <EmptyState title="Chưa có dữ liệu biểu đồ" description="Biểu đồ dự toán so với thực chi xuất hiện khi có hạng mục ngân sách." />
  }
  return (
    <figure className="space-y-2">
      <div className="h-72 w-full" role="img" aria-label="Biểu đồ cột dự toán so với thực chi theo danh mục">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 288 }}>
          <BarChart data={totals} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tickLine={false} fontSize={11} interval={0} />
            <YAxis tickFormatter={formatVndShort} tickLine={false} axisLine={false} fontSize={12} width={56} />
            <Tooltip formatter={(value) => formatVnd(Number(value))} />
            <Legend />
            <Bar dataKey="planned" name="Dự toán" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            <Bar dataKey="actual" name="Thực chi" fill="#f59e0b" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="text-xs text-muted-foreground">Dự toán và thực chi theo danh mục (tr = triệu đồng, tỷ = tỷ đồng)</figcaption>
    </figure>
  )
}
