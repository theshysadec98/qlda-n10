import { EmptyState } from '@/components/EmptyState'
import type { FunnelStep } from '../lib'
import { ChartCard } from './ChartCard'

/** Horizontal bars of the registration → purchase → check-in → feedback funnel. */
export function FunnelChart({ steps }: { steps: FunnelStep[] }) {
  const top = steps[0]?.count ?? 0
  return (
    <ChartCard title="Phễu người tham dự" description="Đăng ký → mua vé → check-in → đánh giá, kèm tỉ lệ chuyển đổi so với bước trước.">
      {top === 0 ? (
        <EmptyState title="Chưa có dữ liệu phễu" description="Phễu xuất hiện khi có người đăng ký tham dự." />
      ) : (
        <ol aria-label="Các bước của phễu" className="space-y-3">
          {steps.map((step) => (
            <li key={step.key} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{step.label}</span>
                <span className="text-muted-foreground">
                  {step.count} người · {step.conversion}%
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-100">
                <div className="h-3 rounded-full bg-indigo-600" style={{ width: `${Math.round((step.count / top) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  )
}
