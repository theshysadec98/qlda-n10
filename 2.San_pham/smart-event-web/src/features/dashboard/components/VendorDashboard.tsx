import { FileX } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { StatusBadge } from '@/components/StatusBadge'
import { formatDateTime, formatVnd } from '@/lib/domain/format'
import { useSession } from '@/stores/session'
import { useVendorDashboard } from '../hooks'
import { nearestDelivery } from '../lib'
import { CONTRACT_STATUS, DELIVERY_STATUS } from '../statusMaps'
import { QueryGate } from '@/components/QueryGate'
import { MissingProfile } from '@/components/MissingProfile'
import { Section } from './Section'

/** Contracts and nearest delivery of the signed-in vendor. */
export function VendorDashboard() {
  const vendorId = useSession((s) => s.user?.vendorId)
  if (!vendorId) return <MissingProfile what="hồ sơ nhà cung cấp" />
  return <VendorOverview vendorId={vendorId} />
}

function VendorOverview({ vendorId }: { vendorId: string }) {
  const eventId = useSession((s) => s.eventId)
  const state = useVendorDashboard(eventId, vendorId)
  return (
    <QueryGate state={state}>
      {({ contracts, deliveries }) => {
        const next = nearestDelivery(deliveries)
        return (
          <div className="grid gap-6 lg:grid-cols-3">
            <Section title="Hợp đồng của tôi" className="lg:col-span-2">
              {contracts.length === 0 ? (
                <EmptyState icon={FileX} title="Chưa có hợp đồng" description="Hợp đồng của bạn cho sự kiện này sẽ hiển thị tại đây." />
              ) : (
                <ul className="divide-y">
                  {contracts.map((contract) => (
                    <li key={contract.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="font-medium">{contract.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatVnd(contract.value)} · đã thanh toán {formatVnd(contract.paid)}
                        </p>
                      </div>
                      <StatusBadge status={contract.status} map={CONTRACT_STATUS} />
                    </li>
                  ))}
                </ul>
              )}
            </Section>
            <Section title="Lần giao gần nhất">
              {next ? (
                <div className="space-y-2 text-sm">
                  <p className="font-medium">{next.item}</p>
                  <p className="text-muted-foreground">{formatDateTime(next.scheduledAt)}</p>
                  <StatusBadge status={next.status} map={DELIVERY_STATUS} />
                </div>
              ) : (
                <EmptyState title="Không có lần giao nào" description="Tất cả đơn giao đã hoàn tất hoặc chưa được lên lịch." />
              )}
            </Section>
          </div>
        )
      }}
    </QueryGate>
  )
}
