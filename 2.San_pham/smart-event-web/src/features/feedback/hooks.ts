import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { FeedbackInput } from '@/api/types'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'
import { useSession } from '@/stores/session'

/** All feedback of an event plus its sessions (for per-session averages). */
export function useFeedbackResults(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    feedback: { queryKey: qk.feedback.list(p), queryFn: () => api.feedback.list(p) },
    sessions: { queryKey: qk.program.list(p), queryFn: () => api.program.list(p) },
  })
}

/** The attendee profile (its schedule) and the sessions of the event, for the survey form. */
export function useSurveyData(eventId: string, attendeeId: string) {
  const p = { eventId }
  return useCombinedQueries({
    attendee: { queryKey: qk.attendees.detail(attendeeId), queryFn: () => api.attendees.get(attendeeId) },
    sessions: { queryKey: qk.program.list(p), queryFn: () => api.program.list(p) },
  })
}

/** Simulated AI summary of an event's feedback. */
export function useFeedbackSummary(eventId: string) {
  return useQuery({ queryKey: qk.ai.feedbackSummary(eventId), queryFn: () => api.ai.summarizeFeedback(eventId) })
}

/** Submits a survey; refreshes the results and the AI summary of that event. */
export function useSubmitFeedback() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: (input: FeedbackInput) => api.feedback.submit(input, actorId),
    onSuccess: (_row, input) => {
      void queryClient.invalidateQueries({ queryKey: qk.feedback.all })
      void queryClient.invalidateQueries({ queryKey: qk.ai.feedbackSummary(input.eventId) })
      void queryClient.invalidateQueries({ queryKey: qk.audit.all })
      toast.success('Cảm ơn bạn đã đánh giá!')
    },
    onError: (error) => toast.error(error.message),
  })
}
