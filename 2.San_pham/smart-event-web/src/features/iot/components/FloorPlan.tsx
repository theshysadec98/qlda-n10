import { Thermometer } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { ZoneLoadLevel } from '@/lib/domain/iot'
import { cn } from '@/lib/utils'
import { LOAD_LABEL, type ZoneSnapshot } from '../lib'

const LEVEL_CLASS: Record<ZoneLoadLevel | 'none', string> = {
  none: 'border-slate-300 bg-white text-slate-700',
  normal: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  busy: 'border-amber-300 bg-amber-50 text-amber-900',
  over: 'border-red-400 bg-red-50 text-red-900',
}

const LEGEND: { swatch: string; label: string }[] = [
  { swatch: 'bg-emerald-400', label: 'Bình thường (< 70%)' },
  { swatch: 'bg-amber-400', label: 'Đông (70–89%)' },
  { swatch: 'bg-red-500', label: 'Quá tải (≥ 90%)' },
]

function ZoneTile({ snapshot }: { snapshot: ZoneSnapshot }) {
  const { zone, people, temperature, load } = snapshot
  const level = load?.level ?? 'none'
  return (
    <div
      role="group"
      aria-label={zone.name}
      data-level={level}
      title={load ? `${zone.name}: ${LOAD_LABEL[load.level]}` : zone.name}
      className={cn(
        'absolute flex flex-col gap-0.5 overflow-hidden rounded-lg border-2 p-1.5 text-[11px] leading-tight transition-colors sm:p-2 sm:text-sm',
        LEVEL_CLASS[level],
      )}
      style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
    >
      {level === 'over' && (
        <span className="pointer-events-none absolute inset-0 animate-pulse rounded-md ring-4 ring-red-400/60 ring-inset" aria-hidden />
      )}
      <span className="truncate font-semibold">{zone.name}</span>
      <span data-testid="zone-people" className="tabular-nums">
        {people === null ? '—' : `${people}/${zone.capacity}`}
      </span>
      {load && <span className="font-medium tabular-nums">{`${Math.round(load.pct)}%`}</span>}
      {temperature !== null && (
        <span className="inline-flex items-center gap-0.5 tabular-nums">
          <Thermometer className="size-3 shrink-0" aria-hidden />
          {`${temperature.toFixed(1)} °C`}
        </span>
      )}
      {level === 'over' && <Badge className="mt-auto w-fit bg-red-600 px-1.5 text-[10px] text-white sm:text-xs">Quá tải</Badge>}
    </div>
  )
}

/** Floor plan: zones drawn at their x/y/w/h percentages, coloured by load (green / amber / red). */
export function FloorPlan({ snapshots }: { snapshots: ZoneSnapshot[] }) {
  return (
    <section aria-label="Sơ đồ mặt bằng" className="space-y-2">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl border bg-slate-100 sm:aspect-[16/9]">
        {snapshots.map((s) => (
          <ZoneTile key={s.zone.id} snapshot={s} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {LEGEND.map((l) => (
          <li key={l.label} className="inline-flex items-center gap-1">
            <span className={cn('size-3 rounded-sm', l.swatch)} aria-hidden />
            {l.label}
          </li>
        ))}
      </ul>
    </section>
  )
}
