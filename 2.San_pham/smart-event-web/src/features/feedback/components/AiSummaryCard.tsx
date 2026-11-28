import { Sparkles } from 'lucide-react'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useFeedbackSummary } from '../hooks'

function Bullets({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  return (
    <div className="space-y-1.5">
      <h3 className={cn('text-sm font-semibold', tone)}>{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Không có.</p>
      ) : (
        <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((t) => <li key={t}>{t}</li>)}</ul>
      )}
    </div>
  )
}

/** Simulated AI digest of the event's feedback: summary, positives, negatives and topic chips. */
export function AiSummaryCard({ eventId }: { eventId: string }) {
  const query = useFeedbackSummary(eventId)
  return (
    <Card className="gap-0 py-0">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles className="size-4 text-indigo-600" aria-hidden />
          <h2 className="text-base font-semibold">AI tóm tắt phản hồi</h2>
          <SimulatedBadge />
        </div>
        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : !query.data ? (
          <LoadingState />
        ) : (
          <>
            <p className="text-sm leading-relaxed">{query.data.summary}</p>
            <div className="grid gap-4 md:grid-cols-2">
              <Bullets title="Điểm tích cực" items={query.data.positives} tone="text-emerald-700" />
              <Bullets title="Điểm cần cải thiện" items={query.data.negatives} tone="text-red-700" />
            </div>
            <ul aria-label="Chủ đề được nhắc đến" className="flex flex-wrap gap-2">
              {query.data.topics.map((t) => (
                <li key={t.topic}>
                  <Badge
                    variant="outline"
                    className={cn(t.sentiment === 'pos' ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-red-300 bg-red-50 text-red-800')}
                  >
                    {t.topic} · {t.count}
                  </Badge>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  )
}
