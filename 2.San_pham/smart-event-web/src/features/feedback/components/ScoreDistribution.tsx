import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardContent } from '@/components/ui/card'
import type { ScoreBucket, NpsGroup } from '../lib'

const GROUP_COLOR: Record<NpsGroup, string> = { promoter: '#059669', passive: '#94a3b8', detractor: '#dc2626' }

/** Bar chart of the number of responses per NPS score 0–10, coloured by NPS group. */
export function ScoreDistribution({ buckets }: { buckets: ScoreBucket[] }) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="space-y-2 p-5">
        <h2 className="text-base font-semibold">Phân bố điểm NPS</h2>
        <div className="h-64 w-full" role="img" aria-label="Biểu đồ cột phân bố điểm NPS từ 0 đến 10">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
            <BarChart data={buckets} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="score" tickLine={false} fontSize={12} interval={0} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip formatter={(value) => [value, 'Phản hồi']} labelFormatter={(score) => `Điểm ${score}`} />
              <Bar dataKey="count" name="Phản hồi" radius={[4, 4, 0, 0]}>
                {buckets.map((b) => <Cell key={b.score} fill={GROUP_COLOR[b.group]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-muted-foreground">Đỏ: phản đối (0–6) · Xám: trung lập (7–8) · Xanh: ủng hộ (9–10)</p>
      </CardContent>
    </Card>
  )
}
