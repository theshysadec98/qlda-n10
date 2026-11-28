import { Gift, Store } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { StatCard } from '@/components/StatCard'
import { useSession } from '@/stores/session'
import { useSponsorDashboard } from '../hooks'
import { QueryGate } from '@/components/QueryGate'
import { MissingProfile } from '@/components/MissingProfile'
import { Section } from './Section'

/** Booth visits and benefit delivery of the signed-in sponsor. */
export function SponsorDashboard() {
  const sponsorId = useSession((s) => s.user?.sponsorId)
  if (!sponsorId) return <MissingProfile what="hồ sơ nhà tài trợ" />
  return <SponsorOverview sponsorId={sponsorId} />
}

function SponsorOverview({ sponsorId }: { sponsorId: string }) {
  const state = useSponsorDashboard(sponsorId)
  return (
    <QueryGate state={state}>
      {({ visits, benefits }) => {
        const done = benefits.filter((b) => b.done).length
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard label="Lượt ghé gian hàng" value={visits.length} icon={Store} />
              <StatCard label="Quyền lợi đã thực hiện" value={`${done}/${benefits.length}`} icon={Gift} />
            </div>
            <Section title="Quyền lợi tài trợ">
              {benefits.length === 0 ? (
                <EmptyState title="Chưa có quyền lợi" description="Quyền lợi tài trợ sẽ hiển thị khi hợp đồng được ký." />
              ) : (
                <ul className="divide-y">
                  {benefits.map((benefit) => (
                    <li key={benefit.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span>{benefit.title}</span>
                      <span className={benefit.done ? 'text-emerald-700' : 'text-muted-foreground'}>
                        {benefit.done ? 'Đã thực hiện' : 'Chưa thực hiện'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        )
      }}
    </QueryGate>
  )
}
