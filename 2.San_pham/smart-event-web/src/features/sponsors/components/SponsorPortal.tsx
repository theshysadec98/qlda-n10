import { Download, Handshake, Store } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { StatCard } from '@/components/StatCard'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { downloadTextFile } from '@/lib/download'
import { formatVnd } from '@/lib/domain/format'
import { useSession } from '@/stores/session'
import { useBoothVisits, useSponsorsData } from '../hooks'
import { STAGE_TITLE, TIER, reportCsv, visitsByHour } from '../lib'
import { BenefitChecklists } from './BenefitChecklists'
import { VisitsChart } from './VisitsChart'

/** Sponsor portal: only the signed-in sponsor's package, benefits and booth visits (scoped by the Api). */
export function SponsorPortal({ sponsorId }: { sponsorId: string }) {
  const eventId = useSession((s) => s.eventId)
  const data = useSponsorsData(eventId, sponsorId)
  const booth = useBoothVisits(sponsorId)
  return (
    <QueryGate state={data}>
      {({ sponsors, sponsorships, benefits }) => (
        <QueryGate state={booth}>
          {({ visits }) => {
            const names = new Map(sponsors.map((s) => [s.id, s.name]))
            const ids = new Set(sponsorships.map((s) => s.id))
            const own = benefits.filter((b) => ids.has(b.sponsorshipId))
            const hours = visitsByHour(visits)
            return (
              <div className="space-y-6">
                <PageHeader
                  title="Gói tài trợ của tôi"
                  description="Gói tài trợ, tiến độ quyền lợi và lượt ghé gian hàng của bạn."
                  actions={
                    <Button variant="outline" onClick={() => downloadTextFile('bao-cao-tai-tro.csv', reportCsv(hours, own))}>
                      <Download /> Tải báo cáo
                    </Button>
                  }
                />
                {sponsorships.length === 0 ? (
                  <EmptyState icon={Handshake} title="Bạn chưa có gói tài trợ" description="Chưa có gói tài trợ nào của bạn trong sự kiện này." />
                ) : (
                  <ul aria-label="Gói tài trợ của tôi" className="grid gap-4 md:grid-cols-2">
                    {sponsorships.map((s) => (
                      <li key={s.id}>
                        <Card className="gap-0 py-0">
                          <CardContent className="space-y-2 p-4">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-medium">{names.get(s.sponsorId) ?? s.sponsorId}</p>
                              <StatusBadge status={s.tier} map={TIER} />
                            </div>
                            <p className="text-2xl font-semibold">{formatVnd(s.amount)}</p>
                            <p className="text-sm text-muted-foreground">Giai đoạn: {STAGE_TITLE[s.stage]}</p>
                          </CardContent>
                        </Card>
                      </li>
                    ))}
                  </ul>
                )}
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold">Tiến độ quyền lợi</h2>
                  <BenefitChecklists label="Quyền lợi của tôi" sponsorships={sponsorships} benefits={own} names={names} canToggle={false} />
                </section>
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold">Lượt ghé gian hàng</h2>
                  <StatCard label="Tổng lượt ghé" value={visits.length} icon={Store} />
                  <VisitsChart hours={hours} />
                </section>
              </div>
            )
          }}
        </QueryGate>
      )}
    </QueryGate>
  )
}
