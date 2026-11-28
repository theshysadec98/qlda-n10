import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { useSession } from '@/stores/session'
import { useSponsorsData, useToggleBenefit, useUpdateStage } from '../hooks'
import { BenefitChecklists } from './BenefitChecklists'
import { PipelineBoard } from './PipelineBoard'
import { SponsorStats } from './SponsorStats'

/** Organizer view: money by tier, the stage pipeline and the benefit checklists of the current event. */
export function OrganizerSponsors() {
  const eventId = useSession((s) => s.eventId)
  const state = useSponsorsData(eventId)
  const updateStage = useUpdateStage()
  const toggleBenefit = useToggleBenefit()
  return (
    <QueryGate state={state}>
      {({ sponsors, sponsorships, benefits }) => {
        const names = new Map(sponsors.map((s) => [s.id, s.name]))
        const ids = new Set(sponsorships.map((s) => s.id))
        return (
          <div className="space-y-6">
            <PageHeader title="Tài trợ" description="Pipeline tài trợ theo giai đoạn, tổng tiền theo hạng và tiến độ quyền lợi." />
            <SponsorStats sponsorships={sponsorships} />
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Pipeline</h2>
              <PipelineBoard sponsorships={sponsorships} names={names} onMove={(s, stage) => updateStage.mutate({ id: s.id, stage })} />
            </section>
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Quyền lợi</h2>
              <BenefitChecklists
                label="Quyền lợi theo gói tài trợ"
                sponsorships={sponsorships}
                benefits={benefits.filter((b) => ids.has(b.sponsorshipId))}
                names={names}
                canToggle
                onToggle={(b, done) => toggleBenefit.mutate({ id: b.id, done })}
              />
            </section>
          </div>
        )
      }}
    </QueryGate>
  )
}
