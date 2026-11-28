import { Card, CardContent } from '@/components/ui/card'
import type { NpsResult } from '@/lib/domain/feedback'
import { npsBand } from '../lib'

const ARC = 'M 10 100 A 90 90 0 0 1 190 100'

/** Semicircle NPS gauge (-100..100) coloured by band, with the promoter / passive / detractor breakdown. */
export function NpsGauge({ result }: { result: NpsResult }) {
  const nps = Math.round(result.nps)
  const band = npsBand(nps)
  const filled = (nps + 100) / 2
  const pct = (n: number) => `${Math.round((n / result.total) * 100)}%`
  return (
    <Card className="gap-0 py-0">
      <CardContent className="space-y-4 p-5">
        <h2 className="text-base font-semibold">Chỉ số NPS</h2>
        <div className="mx-auto w-full max-w-xs">
          <svg viewBox="0 0 200 116" role="img" aria-label={`Chỉ số NPS ${nps}, mức ${band.label}`} className="w-full">
            <path d={ARC} fill="none" stroke="#e2e8f0" strokeWidth="16" strokeLinecap="round" pathLength={100} />
            <path
              d={ARC}
              fill="none"
              stroke={band.color}
              strokeWidth="16"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${filled} 100`}
            />
            <text x="100" y="92" textAnchor="middle" fontSize="34" fontWeight="600" fill={band.color}>{nps}</text>
            <text x="10" y="114" fontSize="9" fill="#64748b">-100</text>
            <text x="190" y="114" fontSize="9" fill="#64748b" textAnchor="end">100</text>
          </svg>
          <p className="text-center text-sm font-medium" style={{ color: band.color }}>{band.label}</p>
        </div>
        <dl className="grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-lg bg-emerald-50 p-2">
            <dt className="text-emerald-800">Ủng hộ (9–10)</dt>
            <dd className="font-semibold">{result.promoters} · {pct(result.promoters)}</dd>
          </div>
          <div className="rounded-lg bg-slate-100 p-2">
            <dt className="text-slate-700">Trung lập (7–8)</dt>
            <dd className="font-semibold">{result.passives} · {pct(result.passives)}</dd>
          </div>
          <div className="rounded-lg bg-red-50 p-2">
            <dt className="text-red-800">Phản đối (0–6)</dt>
            <dd className="font-semibold">{result.detractors} · {pct(result.detractors)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}
