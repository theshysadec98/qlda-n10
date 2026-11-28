import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { SessionInput } from '@/api/types'
import type { Session } from '@/domain'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'
import { useSession } from '@/stores/session'

/** Number of AI recommendations on the attendee view. */
export const RECOMMENDATION_LIMIT = 3

/** Sessions, rooms and speakers of an event: everything both program views render. */
export function useProgramData(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    sessions: { queryKey: qk.program.list(p), queryFn: () => api.program.list(p) },
    rooms: { queryKey: qk.program.rooms(p), queryFn: () => api.program.rooms(p) },
    speakers: { queryKey: qk.program.speakers(), queryFn: () => api.program.speakers() },
  })
}

/** Creates or updates a session (an `id` in the input means update) and refreshes the program. */
export function useUpsertSession() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: (input: SessionInput) => api.program.upsertSession(input, actorId),
    onSuccess: (session: Session, input) => {
      void queryClient.invalidateQueries({ queryKey: qk.program.all })
      toast.success(input.id ? `Đã cập nhật phiên "${session.title}"` : `Đã thêm phiên "${session.title}"`)
    },
    onError: (error) => toast.error(error.message),
  })
}

/** The attendee profile, whose `scheduleSessionIds` is "Lịch của tôi". */
export function useAttendee(attendeeId: string) {
  return useQuery({ queryKey: qk.attendees.detail(attendeeId), queryFn: () => api.attendees.get(attendeeId) })
}

/** Top AI picks for the attendee (never overlapping their schedule). */
export function useRecommendations(attendeeId: string) {
  return useQuery({
    queryKey: qk.ai.recommend(attendeeId, RECOMMENDATION_LIMIT),
    queryFn: () => api.ai.recommendSessions(attendeeId, RECOMMENDATION_LIMIT),
  })
}

/** Adds the session to the attendee's schedule, or removes it when already there. */
export function useToggleSchedule(attendeeId: string) {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: (session: Session) => api.attendees.toggleSchedule(attendeeId, session.id, actorId),
    onSuccess: (attendee, session) => {
      void queryClient.invalidateQueries({ queryKey: qk.attendees.all })
      void queryClient.invalidateQueries({ queryKey: qk.ai.all })
      toast.success(
        attendee.scheduleSessionIds.includes(session.id)
          ? `Đã thêm "${session.title}" vào lịch`
          : `Đã bỏ "${session.title}" khỏi lịch`,
      )
    },
    onError: (error) => toast.error(error.message),
  })
}
