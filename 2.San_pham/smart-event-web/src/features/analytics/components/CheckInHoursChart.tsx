import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '@/components/EmptyState'
import type { CheckInHour } from '../lib'
import { ChartCard } from './ChartCard'

/** Check-ins per hour of day. */
export function CheckInHoursChart({ hours }: { hours: CheckInHour[] }) {
  const total = hours.reduce((sum, h) => sum + h.count, 0)
  return (
    <ChartCard title="Check-in theo giờ" description="Số lượt check-in tại cổng trong từng giờ của ngày.">
      {total === 0 ? (
        <EmptyState title="Chưa có lượt check-in" description="Biểu đồ xuất hiện khi có người check-in." />
      ) : (
        <div className="h-64 w-full" role="img" aria-label="Biểu đồ cột check-in theo giờ">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
            <BarChart data={hours} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickLine={false} fontSize={12} interval="preserveStartEnd" />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip formatter={(value) => [value, 'Check-in']} />
              <Bar dataKey="count" name="Check-in" fill="#0891b2" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  )
}
