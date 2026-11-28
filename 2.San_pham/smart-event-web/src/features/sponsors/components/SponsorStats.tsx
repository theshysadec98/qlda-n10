import { Coins, Gem, Medal, Trophy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { StatCard } from '@/components/StatCard'
import type { SponsorTier, Sponsorship } from '@/domain'
import { formatVnd } from '@/lib/domain/format'
import { TIER, tierTotals } from '../lib'

const TIER_ICON: Record<SponsorTier, LucideIcon> = { diamond: Gem, gold: Trophy, silver: Medal }

/** Overall and per-tier money: committed (signed + paid) as the value, the whole pipeline as the hint. */
export function SponsorStats({ sponsorships }: { sponsorships: Sponsorship[] }) {
  const { tiers, overall } = tierTotals(sponsorships)
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Tổng đã cam kết" value={formatVnd(overall.committed)} hint={`Pipeline: ${formatVnd(overall.pipeline)}`} icon={Coins} />
      {tiers.map(({ tier, committed, pipeline }) => (
        <StatCard
          key={tier}
          label={`Hạng ${TIER[tier].label}`}
          value={formatVnd(committed)}
          hint={`Pipeline: ${formatVnd(pipeline)}`}
          icon={TIER_ICON[tier]}
        />
      ))}
    </div>
  )
}
