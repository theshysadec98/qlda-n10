import { Store } from 'lucide-react'
import { MissingProfile } from '@/components/MissingProfile'
import { QueryGate } from '@/components/QueryGate'
import { StatCard } from '@/components/StatCard'
import { VisitsChart } from '@/features/sponsors/components/VisitsChart'
import { useBoothVisits } from '@/features/sponsors/hooks'
import { visitsByHour } from '@/features/sponsors/lib'
import { useSession } from '@/stores/session'
import { ChartCard } from './ChartCard'

/** Sponsor view: only the sponsor's own booth analytics (the Api scopes the visits to `sponsorId`). */
export function BoothAnalytics() {
  const sponsorId = useSession((s) => s.user?.sponsorId)
  if (!sponsorId) return <MissingProfile what="hồ sơ nhà tài trợ" />
  return <BoothSection sponsorId={sponsorId} />
}

function BoothSection({ sponsorId }: { sponsorId: string }) {
  const state = useBoothVisits(sponsorId)
  return (
    <QueryGate state={state}>
      {({ visits }) => (
        <section aria-label="Gian hàng của tôi" className="space-y-4">
          <StatCard label="Tổng lượt ghé gian hàng" value={visits.length} icon={Store} />
          <ChartCard title="Gian hàng của tôi" description="Lượt người tham dự ghé gian hàng của bạn theo giờ trong ngày.">
            <VisitsChart hours={visitsByHour(visits)} />
          </ChartCard>
        </section>
      )}
    </QueryGate>
  )
}
