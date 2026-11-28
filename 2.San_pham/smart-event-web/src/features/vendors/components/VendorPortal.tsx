import { FileX } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { StatusBadge } from '@/components/StatusBadge'
import { Progress } from '@/components/ui/progress'
import { formatVnd } from '@/lib/domain/format'
import { useSession } from '@/stores/session'
import { useVendorsData } from '../hooks'
import { CONTRACT_STATUS, groupDeliveriesByDay, paidPercent } from '../lib'
import { DeliverySchedule } from './DeliverySchedule'

/** Vendor portal: only the signed-in vendor's contracts and deliveries (scoped by the Api), with status updates. */
export function VendorPortal({ vendorId }: { vendorId: string }) {
  const eventId = useSession((s) => s.eventId)
  const state = useVendorsData(eventId, vendorId)
  return (
    <QueryGate state={state}>
      {({ vendors, contracts, deliveries }) => (
        <>
          <PageHeader title="Hợp đồng của tôi" description="Hợp đồng và lịch giao hàng của bạn trong sự kiện; cập nhật trạng thái khi giao hoặc lắp đặt." />
          {contracts.length === 0 ? (
            <EmptyState icon={FileX} title="Bạn chưa có hợp đồng nào" description="Chưa có hợp đồng nào của bạn trong sự kiện này." />
          ) : (
            <>
              <ul aria-label="Hợp đồng của tôi" className="grid gap-4 md:grid-cols-2">
                {contracts.map((c) => (
                  <li key={c.id} className="space-y-3 rounded-xl border bg-white p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium">{c.title}</p>
                      <StatusBadge status={c.status} map={CONTRACT_STATUS} />
                    </div>
                    <p className="text-sm text-muted-foreground">Giá trị {formatVnd(c.value)} · Đã thanh toán {formatVnd(c.paid)}</p>
                    <Progress value={paidPercent(c)} aria-label={`Đã thanh toán ${paidPercent(c)}%`} className="h-1.5" />
                  </li>
                ))}
              </ul>
              <h2 className="mt-8 mb-3 text-lg font-semibold">Lịch giao hàng</h2>
              <DeliverySchedule days={groupDeliveriesByDay(deliveries, contracts, vendors)} label="Lịch giao hàng của tôi" />
            </>
          )}
        </>
      )}
    </QueryGate>
  )
}
