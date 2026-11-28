import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { SponsorStage } from '@/domain'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'
import { useSession } from '@/stores/session'

/**
 * Sponsors, sponsorships of the event and their benefits. With `sponsorId` the Api itself scopes every
 * list to that sponsor (sponsor portal); without it the organizer sees the whole pipeline.
 * Benefits are narrowed to the event's sponsorships (the Api's benefit filter is not event-scoped).
 */
export function useSponsorsData(eventId: string, sponsorId?: string) {
  const listParams = { sponsorId }
  const scope = { eventId, sponsorId }
  return useCombinedQueries({
    sponsors: { queryKey: qk.sponsors.list(listParams), queryFn: () => api.sponsors.list(listParams) },
    sponsorships: { queryKey: qk.sponsors.sponsorships(scope), queryFn: () => api.sponsors.sponsorships(scope) },
    benefits: { queryKey: qk.sponsors.benefits(listParams), queryFn: () => api.sponsors.benefits(listParams) },
  })
}

/** Booth visits of one sponsor (scoped by the Api). */
export function useBoothVisits(sponsorId: string) {
  const params = { sponsorId }
  return useCombinedQueries({
    visits: { queryKey: qk.sponsors.boothVisits(params), queryFn: () => api.sponsors.boothVisits(params) },
  })
}

/** Moves a sponsorship to another pipeline stage (recorded in the audit log). */
export function useUpdateStage() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: SponsorStage }) => api.sponsors.updateStage(id, stage, actorId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.sponsors.all })
      toast.success('Đã chuyển giai đoạn tài trợ')
    },
    onError: (error) => toast.error(error.message),
  })
}

/** Marks a sponsor benefit delivered or not. */
export function useToggleBenefit() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => api.sponsors.toggleBenefit(id, done, actorId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.sponsors.all })
      toast.success('Đã cập nhật quyền lợi')
    },
    onError: (error) => toast.error(error.message),
  })
}
