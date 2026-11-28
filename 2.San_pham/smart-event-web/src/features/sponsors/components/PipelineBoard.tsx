import { Handshake, MoreVertical } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SPONSOR_STAGES } from '@/domain'
import type { SponsorStage, Sponsorship } from '@/domain'
import { formatVnd } from '@/lib/domain/format'
import { STAGE_TITLE, TIER, groupByStage } from '../lib'

interface PipelineBoardProps {
  sponsorships: Sponsorship[]
  /** Sponsor id → display name. */
  names: ReadonlyMap<string, string>
  onMove: (sponsorship: Sponsorship, stage: SponsorStage) => void
}

function PipelineCard({ sponsorship, name, onMove }: { sponsorship: Sponsorship; name: string; onMove: PipelineBoardProps['onMove'] }) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-sm font-medium text-slate-900">{name}</p>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="-mt-1 -mr-2 size-7 shrink-0" aria-label={`Chuyển giai đoạn: ${name}`}>
                <MoreVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Chuyển sang</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {SPONSOR_STAGES.filter((stage) => stage !== sponsorship.stage).map((stage) => (
                <DropdownMenuItem key={stage} onSelect={() => onMove(sponsorship, stage)}>
                  {STAGE_TITLE[stage]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <StatusBadge status={sponsorship.tier} map={TIER} />
          <span className="font-medium text-slate-700">{formatVnd(sponsorship.amount)}</span>
        </div>
      </CardContent>
    </Card>
  )
}

/** Sponsorship pipeline Kanban: one column per stage; cards move through a dropdown menu. */
export function PipelineBoard({ sponsorships, names, onMove }: PipelineBoardProps) {
  if (sponsorships.length === 0) {
    return <EmptyState icon={Handshake} title="Chưa có nhà tài trợ" description="Sự kiện này chưa có gói tài trợ nào trong pipeline." />
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {groupByStage(sponsorships).map((group) => (
        <section key={group.stage} aria-label={group.title} className="min-w-0 space-y-3 rounded-xl bg-slate-100/70 p-3">
          <h3 className="flex items-center justify-between text-sm font-semibold text-slate-700">
            {group.title}
            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-muted-foreground">{group.items.length}</span>
          </h3>
          {group.items.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">Không có nhà tài trợ</p>
          ) : (
            group.items.map((s) => <PipelineCard key={s.id} sponsorship={s} name={names.get(s.sponsorId) ?? s.sponsorId} onMove={onMove} />)
          )}
        </section>
      ))}
    </div>
  )
}
