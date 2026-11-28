import { TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/EmptyState'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { ZoneAlert } from '../lib'

/** Zones that are busy or over capacity according to the latest sensor readings. */
export function ZoneAlerts({ alerts }: { alerts: ZoneAlert[] }) {
  if (alerts.length === 0) {
    return <EmptyState title="Không có cảnh báo" description="Mọi khu vực đang hoạt động bình thường." />
  }
  return (
    <ul className="space-y-2">
      {alerts.map(({ zone, people, pct, level }) => (
        <li key={zone.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border p-3">
          <div className="flex items-center gap-2">
            <TriangleAlert className={cn('size-4 shrink-0', level === 'over' ? 'text-red-600' : 'text-amber-600')} aria-hidden />
            <Link to="/iot" className="text-sm font-medium hover:underline">
              {zone.name}
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
            {people}/{zone.capacity}
            <Badge
              variant="outline"
              className={level === 'over' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-800'}
            >
              {level === 'over' ? 'Quá tải' : 'Đông'} {Math.round(pct)}%
            </Badge>
          </div>
        </li>
      ))}
    </ul>
  )
}
