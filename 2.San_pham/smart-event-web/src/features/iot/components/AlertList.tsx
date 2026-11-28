import { TriangleAlert, WifiOff } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { formatRelativeTime, type IotAlert } from '../lib'

/** Current alerts (busy/over zones, offline devices), newest first. */
export function AlertList({ alerts, now }: { alerts: IotAlert[]; now: Date }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cảnh báo</CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <EmptyState title="Không có cảnh báo" description="Mọi khu vực và thiết bị đang hoạt động bình thường." className="py-8" />
        ) : (
          <ul aria-label="Cảnh báo" className="max-h-96 space-y-2 overflow-y-auto">
            {alerts.map((a) => {
              const Icon = a.kind === 'device_offline' ? WifiOff : TriangleAlert
              return (
                <li key={a.id} className="flex gap-2 rounded-lg border p-2 text-sm">
                  <Icon className={cn('mt-0.5 size-4 shrink-0', a.severity === 'danger' ? 'text-red-600' : 'text-amber-600')} aria-hidden />
                  <div className="min-w-0">
                    <p className="font-medium">{a.title}</p>
                    <p className="text-muted-foreground">{a.description}</p>
                    <p className="text-xs text-muted-foreground">{formatRelativeTime(a.at, now)}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
