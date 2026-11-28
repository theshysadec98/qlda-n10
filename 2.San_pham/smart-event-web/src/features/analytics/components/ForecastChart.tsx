import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '@/components/EmptyState'
import { QueryGate } from '@/components/QueryGate'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { useSession } from '@/stores/session'
import { useForecast } from '../hooks'
import { forecastRows } from '../lib'
import { ChartCard } from './ChartCard'

/** AI attendance forecast: predicted attendance vs registrations to date. */
export function ForecastChart() {
  const eventId = useSession((s) => s.eventId)
  const state = useForecast(eventId)
  return (
    <ChartCard
      title="AI dự báo lượng khách"
      description="Dự báo số người tham dự (đường dự báo) so với lượt đăng ký thực tế tích lũy."
      aside={<SimulatedBadge />}
    >
      <QueryGate state={state}>
        {({ forecast }) =>
          forecast.length === 0 ? (
            <EmptyState title="Chưa đủ dữ liệu để dự báo" description="Dự báo xuất hiện khi có người đăng ký tham dự." />
          ) : (
            <div className="h-64 w-full" role="img" aria-label="Biểu đồ đường dự báo so với thực tế">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
                <LineChart data={forecastRows(forecast)} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" tickLine={false} fontSize={12} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="predicted" name="Dự báo" stroke="#f59e0b" strokeDasharray="5 3" dot={false} />
                  <Line type="monotone" dataKey="actual" name="Thực tế" stroke="#4f46e5" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )
        }
      </QueryGate>
    </ChartCard>
  )
}
