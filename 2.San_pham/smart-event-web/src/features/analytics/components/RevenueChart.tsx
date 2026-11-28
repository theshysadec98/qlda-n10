import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '@/components/EmptyState'
import { formatVnd, formatVndShort } from '@/lib/domain/format'
import type { TicketRevenue } from '../lib'
import { ChartCard } from './ChartCard'

/** Revenue of paid orders per ticket type. */
export function RevenueChart({ rows }: { rows: TicketRevenue[] }) {
  const total = rows.reduce((sum, r) => sum + r.revenue, 0)
  return (
    <ChartCard title="Doanh thu vé theo loại vé" description="Doanh thu vé thực thu (sau giảm giá) từ các đơn đã thanh toán, chưa gồm tài trợ (tr = triệu đồng, tỷ = tỷ đồng).">
      {total === 0 ? (
        <EmptyState title="Chưa có doanh thu" description="Biểu đồ xuất hiện khi có đơn hàng đã thanh toán." />
      ) : (
        <div className="h-64 w-full" role="img" aria-label="Biểu đồ cột doanh thu theo loại vé">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
            <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              {/* Angled labels: 8 ticket types side by side overlap ("Sinh viênDoanh nghiệp") at card width. */}
              <XAxis dataKey="name" tickLine={false} fontSize={11} interval={0} angle={-30} textAnchor="end" height={56} />
              <YAxis tickFormatter={formatVndShort} tickLine={false} axisLine={false} fontSize={12} width={56} />
              <Tooltip formatter={(value) => [formatVnd(Number(value)), 'Doanh thu']} />
              <Bar dataKey="revenue" name="Doanh thu" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  )
}
