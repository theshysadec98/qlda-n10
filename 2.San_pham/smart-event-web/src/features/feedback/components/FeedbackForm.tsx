import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { Session } from '@/domain'
import { formatTime } from '@/lib/domain/format'
import { useSession } from '@/stores/session'
import { useSubmitFeedback, useSurveyData } from '../hooks'
import { COMMENT_MAX, feedbackFormSchema, toFeedbackInput, type FeedbackFormValues } from '../lib'
import { NpsPicker } from './NpsPicker'
import { StarRating } from './StarRating'

function FieldError({ message }: { message?: string }) {
  return message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null
}

function ThankYou({ onAgain }: { onAgain: () => void }) {
  return (
    <EmptyState
      icon={CheckCircle2}
      title="Đã ghi nhận đánh giá của bạn"
      description="Ý kiến của bạn giúp ban tổ chức cải thiện các sự kiện tiếp theo."
      action={<Button variant="outline" onClick={onAgain}>Gửi đánh giá khác</Button>}
    />
  )
}

interface SurveyProps {
  eventId: string
  attendeeId: string
  /** Sessions of the attendee's schedule in time order. */
  sessions: Session[]
}

function Survey({ eventId, attendeeId, sessions }: SurveyProps) {
  const submit = useSubmitFeedback()
  const [sent, setSent] = useState(false)
  const { control, register, handleSubmit, reset, formState: { errors } } = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackFormSchema),
    defaultValues: { sessionRatings: {}, comment: '' },
  })
  const scheduleIds = sessions.map((s) => s.id)
  const onSubmit = handleSubmit((form) =>
    submit.mutate(toFeedbackInput(form, eventId, attendeeId, scheduleIds), {
      onSuccess: () => {
        reset({ sessionRatings: {}, comment: '' })
        setSent(true)
      },
    }),
  )
  if (sent) return <ThankYou onAgain={() => setSent(false)} />
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-6">
      <Card className="gap-0 py-0">
        <CardContent className="space-y-6 p-5">
          <div className="space-y-2">
            <Label>Bạn có sẵn lòng giới thiệu sự kiện này cho bạn bè, đồng nghiệp không?</Label>
            <Controller control={control} name="nps" render={({ field }) => <NpsPicker value={field.value} onChange={field.onChange} invalid={!!errors.nps} />} />
            <FieldError message={errors.nps?.message} />
          </div>
          <div className="space-y-2">
            <Label>Đánh giá chung về sự kiện</Label>
            <Controller control={control} name="rating" render={({ field }) => <StarRating label="Đánh giá chung" value={field.value} onChange={field.onChange} invalid={!!errors.rating} />} />
            <FieldError message={errors.rating?.message} />
          </div>
        </CardContent>
      </Card>

      <Card className="gap-0 py-0">
        <CardContent className="space-y-4 p-5">
          <div>
            <h2 className="text-base font-semibold">Đánh giá từng phiên (không bắt buộc)</h2>
            <p className="text-sm text-muted-foreground">Các phiên trong lịch của bạn. Bấm lại vào sao đang chọn để bỏ đánh giá.</p>
          </div>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Bạn chưa thêm phiên nào vào lịch của sự kiện này.</p>
          ) : (
            <Controller
              control={control}
              name="sessionRatings"
              render={({ field }) => (
                <ul className="divide-y">
                  {sessions.map((s) => (
                    <li key={s.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-medium">{s.title}</p>
                        <p className="text-xs text-muted-foreground">{formatTime(s.startAt)} – {formatTime(s.endAt)} · {s.track}</p>
                      </div>
                      <StarRating
                        label={`Đánh giá phiên ${s.title}`}
                        value={field.value[s.id]}
                        clearable
                        onChange={(rating) => {
                          const { [s.id]: _removed, ...rest } = field.value
                          field.onChange(rating === undefined ? rest : { ...rest, [s.id]: rating })
                        }}
                      />
                    </li>
                  ))}
                </ul>
              )}
            />
          )}
        </CardContent>
      </Card>

      <Card className="gap-0 py-0">
        <CardContent className="space-y-2 p-5">
          <Label htmlFor="feedback-comment">Nhận xét (không bắt buộc)</Label>
          <Textarea id="feedback-comment" rows={4} aria-invalid={!!errors.comment} placeholder="Điều bạn thích, điều cần cải thiện…" {...register('comment')} />
          <p className="text-xs text-muted-foreground">Tối đa {COMMENT_MAX} ký tự.</p>
          <FieldError message={errors.comment?.message} />
        </CardContent>
      </Card>

      <Button type="submit" disabled={submit.isPending}>Gửi đánh giá</Button>
    </form>
  )
}

/** Post-event survey of the signed-in attendee: NPS, overall rating, per-session ratings and a comment. */
export function FeedbackForm({ attendeeId }: { attendeeId: string }) {
  const eventId = useSession((s) => s.eventId)
  const state = useSurveyData(eventId, attendeeId)
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Đánh giá sự kiện" description="Chia sẻ trải nghiệm của bạn — chỉ mất khoảng một phút." />
      <QueryGate state={state}>
        {({ attendee, sessions }) => (
          <Survey
            key={eventId}
            eventId={eventId}
            attendeeId={attendeeId}
            sessions={sessions
              .filter((s) => attendee.scheduleSessionIds.includes(s.id))
              .sort((a, b) => a.startAt.localeCompare(b.startAt))}
          />
        )}
      </QueryGate>
    </div>
  )
}
