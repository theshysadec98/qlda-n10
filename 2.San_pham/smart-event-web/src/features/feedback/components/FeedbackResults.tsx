import { MessageSquareHeart, MessagesSquare, Star } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { StatCard } from '@/components/StatCard'
import { computeNps } from '@/lib/domain/feedback'
import { useSession } from '@/stores/session'
import { useFeedbackResults } from '../hooks'
import { averageRating, scoreDistribution, sessionAverages } from '../lib'
import { AiSummaryCard } from './AiSummaryCard'
import { CommentsTable } from './CommentsTable'
import { NpsGauge } from './NpsGauge'
import { ScoreDistribution } from './ScoreDistribution'
import { SessionAveragesTable } from './SessionAveragesTable'

/** Organizer view: NPS gauge, score distribution, per-session averages, comments and the AI digest of the current event. */
export function FeedbackResults() {
  const eventId = useSession((s) => s.eventId)
  const state = useFeedbackResults(eventId)
  return (
    <QueryGate state={state}>
      {({ feedback, sessions }) => {
        if (feedback.length === 0) {
          return (
            <div>
              <PageHeader title="Kết quả đánh giá" description="NPS, điểm đánh giá và nhận xét của người tham dự." />
              <EmptyState
                icon={MessageSquareHeart}
                title="Chưa có đánh giá cho sự kiện này"
                description="Chọn sự kiện đã kết thúc để xem đánh giá."
              />
            </div>
          )
        }
        const nps = computeNps(feedback.map((f) => f.nps))
        return (
          <div className="space-y-6">
            <PageHeader title="Kết quả đánh giá" description="NPS, điểm đánh giá và nhận xét của người tham dự." />
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard label="Tổng phản hồi" value={feedback.length} icon={MessagesSquare} />
              <StatCard label="Điểm đánh giá trung bình" value={`${averageRating(feedback).toFixed(1)} / 5`} icon={Star} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <NpsGauge result={nps} />
              <ScoreDistribution buckets={scoreDistribution(feedback)} />
            </div>
            <AiSummaryCard eventId={eventId} />
            <SessionAveragesTable rows={sessionAverages(feedback, sessions)} />
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Nhận xét của người tham dự</h2>
              <CommentsTable feedback={feedback} />
            </section>
          </div>
        )
      }}
    </QueryGate>
  )
}
