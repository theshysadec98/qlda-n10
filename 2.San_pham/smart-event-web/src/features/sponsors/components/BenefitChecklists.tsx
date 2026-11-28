import { Gift } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { StatusBadge } from '@/components/StatusBadge'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import type { SponsorBenefit, Sponsorship } from '@/domain'
import { TIER, benefitProgress } from '../lib'

interface BenefitChecklistsProps {
  sponsorships: Sponsorship[]
  benefits: SponsorBenefit[]
  /** Sponsor id → display name. */
  names: ReadonlyMap<string, string>
  /** Organizers tick benefits; sponsors only see them. */
  canToggle: boolean
  onToggle?: (benefit: SponsorBenefit, done: boolean) => void
  /** Accessible name of the list of cards. */
  label: string
}

/** One checklist card per sponsorship with its benefit progress; read-only unless `canToggle`. */
export function BenefitChecklists({ sponsorships, benefits, names, canToggle, onToggle, label }: BenefitChecklistsProps) {
  const withBenefits = sponsorships.filter((s) => benefits.some((b) => b.sponsorshipId === s.id))
  if (withBenefits.length === 0) {
    return <EmptyState icon={Gift} title="Chưa có quyền lợi" description="Quyền lợi tài trợ sẽ hiển thị khi gói tài trợ được thiết lập." />
  }
  return (
    <ul aria-label={label} className="grid gap-4 md:grid-cols-2">
      {withBenefits.map((s) => {
        const own = benefits.filter((b) => b.sponsorshipId === s.id)
        const progress = benefitProgress(own)
        const name = names.get(s.sponsorId) ?? s.sponsorId
        return (
          <li key={s.id}>
            <Card className="gap-0 py-0">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{name}</p>
                  <StatusBadge status={s.tier} map={TIER} />
                </div>
                <Progress value={progress.percent} aria-label={`Tiến độ quyền lợi ${name}: ${progress.done}/${progress.total}`} className="h-1.5" />
                <p className="text-xs text-muted-foreground">
                  Đã thực hiện {progress.done}/{progress.total} quyền lợi
                </p>
                <ul className="divide-y">
                  {own.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      {canToggle ? (
                        <label className="flex min-w-0 items-center gap-2">
                          <Checkbox
                            checked={b.done}
                            onCheckedChange={(value) => onToggle?.(b, value === true)}
                            aria-label={`${b.title} (${name})`}
                          />
                          <span className={b.done ? 'text-muted-foreground line-through' : undefined}>{b.title}</span>
                        </label>
                      ) : (
                        <>
                          <span>{b.title}</span>
                          <span className={b.done ? 'text-emerald-700' : 'text-muted-foreground'}>{b.done ? 'Đã thực hiện' : 'Chưa thực hiện'}</span>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </li>
        )
      })}
    </ul>
  )
}
