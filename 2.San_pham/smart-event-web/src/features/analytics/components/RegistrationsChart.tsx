import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '@/components/EmptyState'
import type { RegistrationPoint } from '../lib'
import { ChartCard } from './ChartCard'

/** Registrations per day since the first one. */
export function RegistrationsChart({ points }: { points: RegistrationPoint[] }) {
  return (
    <ChartCard title="Đăng ký theo ngày" description="Số lượt đăng ký mới mỗi ngày kể từ lượt đăng ký đầu tiên.">
      {points.length === 0 ? (
        <EmptyState title="Chưa có đăng ký" description="Biểu đồ xuất hiện khi có người đăng ký tham dự." />
      ) : (
        <div className="h-64 w-full" role="img" aria-label="Biểu đồ vùng đăng ký theo ngày">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tickLine={false} fontSize={12} interval="preserveStartEnd" />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip formatter={(value) => [value, 'Đăng ký']} />
              <Area type="monotone" dataKey="count" name="Đăng ký" stroke="#4f46e5" fill="#c7d2fe" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  )
}
