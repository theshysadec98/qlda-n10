import { Progress } from '@/components/ui/progress'
import type { CheckInStats } from '../lib'

/** Live "Đã check-in X / Y" counter with a progress bar. */
export function CheckInCounter({ stats }: { stats: CheckInStats }) {
  return (
    <div data-testid="checkin-counter" className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-base font-semibold text-slate-900">
          Đã check-in {stats.checkedIn} / {stats.total}
        </p>
        <p className="text-2xl font-bold tabular-nums text-indigo-600">{stats.percent}%</p>
      </div>
      <Progress value={stats.percent} aria-label="Tỉ lệ check-in" />
    </div>
  )
}
