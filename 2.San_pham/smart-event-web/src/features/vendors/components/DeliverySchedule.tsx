import { PackageX } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatDate, formatTime } from '@/lib/domain/format'
import { useUpdateDelivery } from '../hooks'
import { DELIVERY_STATUS, nextDeliveryStatus, type DeliveryDay } from '../lib'

/** Deliveries grouped by day; each one offers a button that advances it to the next status only. */
export function DeliverySchedule({ days, label }: { days: DeliveryDay[]; label: string }) {
  const update = useUpdateDelivery()
  if (days.length === 0) {
    return <EmptyState icon={PackageX} title="Chưa có lịch giao hàng" description="Chưa có đợt giao hàng nào trong sự kiện này." />
  }
  return (
    <div role="list" aria-label={label} className="space-y-4">
      {days.map(({ day, items }) => (
        <section key={day} role="listitem" className="overflow-hidden rounded-xl border bg-white">
          <h3 className="border-b bg-slate-50 px-4 py-2 text-sm font-semibold">{formatDate(items[0]?.delivery.scheduledAt ?? day)}</h3>
          <ul className="divide-y">
            {items.map(({ delivery, vendorName }) => {
              const next = nextDeliveryStatus(delivery.status)
              return (
                <li key={delivery.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                  <div className="min-w-0">
                    <p className="font-medium">{delivery.item}</p>
                    <p className="text-sm text-muted-foreground">{vendorName} · {formatTime(delivery.scheduledAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={delivery.status} map={DELIVERY_STATUS} />
                    {next && (
                      <Button
                        size="sm"
                        variant="outline"
                        title={`Chuyển sang: ${DELIVERY_STATUS[next].label}`}
                        aria-label={`Cập nhật trạng thái ${delivery.item}: chuyển sang ${DELIVERY_STATUS[next].label}`}
                        disabled={update.isPending && update.variables?.id === delivery.id}
                        onClick={() => update.mutate({ id: delivery.id, status: next })}
                      >
                        Cập nhật trạng thái
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
