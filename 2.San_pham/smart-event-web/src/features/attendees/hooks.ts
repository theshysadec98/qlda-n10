import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { AttendeeImportRow } from '@/api/types'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'
import { useSession } from '@/stores/session'

/** Everything the attendee table and its detail sheet need for one event. */
export function useAttendeesData(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    attendees: { queryKey: qk.attendees.list(p), queryFn: () => api.attendees.list(p) },
    tickets: { queryKey: qk.tickets.list(p), queryFn: () => api.tickets.list(p) },
    ticketTypes: { queryKey: qk.tickets.ticketTypes(p), queryFn: () => api.tickets.ticketTypes(p) },
    orders: { queryKey: qk.orders.list(p), queryFn: () => api.orders.list(p) },
    checkins: { queryKey: qk.checkins.list(p), queryFn: () => api.checkins.list(p) },
  })
}

/** Adds the validated CSV rows to the event's attendee list. */
export function useImportAttendees(eventId: string) {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: (rows: AttendeeImportRow[]) => api.attendees.importMany(eventId, rows, actorId),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: qk.attendees.all })
      toast.success(`Đã nhập ${created.length} người tham dự`)
    },
    onError: (error) => toast.error(error.message),
  })
}
