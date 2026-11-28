import { Sparkles } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Session } from '@/domain'
import { formatDateTime } from '@/lib/domain/format'
import { useRecommendations } from '../hooks'

interface RecommendationCardProps {
  attendeeId: string
  onAdd: (session: Session) => void
  pending: boolean
}

/** "AI gợi ý cho bạn": simulated session picks with the reason of each, addable to the schedule. */
export function RecommendationCard({ attendeeId, onAdd, pending }: RecommendationCardProps) {
  const { data, isPending, isError } = useRecommendations(attendeeId)
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <Sparkles className="size-4 text-indigo-600" aria-hidden />
        <CardTitle className="text-base">AI gợi ý cho bạn</CardTitle>
        <SimulatedBadge />
      </CardHeader>
      <CardContent>
        {isPending ? (
          <p className="text-sm text-muted-foreground">Đang tìm phiên phù hợp…</p>
        ) : isError ? (
          <p role="alert" className="text-sm text-destructive">Không tải được gợi ý. Vui lòng thử lại sau.</p>
        ) : data.length === 0 ? (
          <EmptyState title="Chưa có gợi ý" description="Cập nhật sở thích hoặc bỏ bớt phiên trong lịch để nhận thêm gợi ý." />
        ) : (
          <ul className="divide-y">
            {data.map(({ session, reason }) => (
              <li key={session.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">{session.title}</p>
                  <p className="text-sm text-muted-foreground">{formatDateTime(session.startAt)}</p>
                  <p className="text-sm text-indigo-700">{reason}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => onAdd(session)}
                  aria-label={`Thêm gợi ý vào lịch: ${session.title}`}
                  className="shrink-0 self-start"
                >
                  Thêm vào lịch
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
