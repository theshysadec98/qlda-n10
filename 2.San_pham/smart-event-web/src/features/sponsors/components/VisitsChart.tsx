import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '@/components/EmptyState'
import type { HourBucket } from '../lib'

/** Booth visits per hour of day. */
export function VisitsChart({ hours }: { hours: HourBucket[] }) {
  const total = hours.reduce((sum, h) => sum + h.visits, 0)
  if (total === 0) {
    return <EmptyState title="Chưa có lượt ghé" description="Chưa có người tham dự nào ghé gian hàng của bạn." />
  }
  return (
    <figure className="space-y-2">
      <div className="h-64 w-full" role="img" aria-label="Biểu đồ lượt ghé gian hàng theo giờ">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
          <BarChart data={hours} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tickLine={false} fontSize={12} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
            <Tooltip formatter={(value) => [value, 'Lượt ghé']} />
            <Bar dataKey="visits" name="Lượt ghé" fill="#4f46e5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="text-xs text-muted-foreground">{total} lượt ghé gian hàng theo giờ trong ngày</figcaption>
    </figure>
  )
}
