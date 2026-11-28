import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '@/components/EmptyState'
import { CHART_DAYS, type RegistrationDay } from '../lib'

/** Registrations per day over the last 14 days. */
export function RegistrationChart({ days }: { days: RegistrationDay[] }) {
  const total = days.reduce((sum, d) => sum + d.count, 0)
  if (total === 0) {
    return <EmptyState title="Chưa có đăng ký" description={`Không có lượt đăng ký nào trong ${CHART_DAYS} ngày qua.`} />
  }
  return (
    <figure className="space-y-2">
      <div className="h-64 w-full" role="img" aria-label={`Biểu đồ đăng ký ${CHART_DAYS} ngày gần nhất`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
          <BarChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} fontSize={12} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
            <Tooltip formatter={(value) => [value, 'Đăng ký']} />
            <Bar dataKey="count" name="Đăng ký" fill="#4f46e5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="text-xs text-muted-foreground">
        {total} lượt đăng ký trong {CHART_DAYS} ngày gần nhất
      </figcaption>
    </figure>
  )
}
