import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { IncidentInput, ShiftInput } from '@/api/types'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'
import { useSession } from '@/stores/session'

/** Staff, all shifts and zones: what the organizer views render (filter shifts with `shiftsOfStaff`). */
export function useStaffData(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    staff: { queryKey: qk.staff.list(p), queryFn: () => api.staff.list(p) },
    shifts: { queryKey: qk.staff.shifts({}), queryFn: () => api.staff.shifts({}) },
    zones: { queryKey: qk.iot.zones(p), queryFn: () => api.iot.zones(p) },
  })
}

/** Shifts of one staff member and the zones of the event. */
export function useMyShiftsData(eventId: string, staffId: string) {
  return useCombinedQueries({
    shifts: { queryKey: qk.staff.shifts({ staffId }), queryFn: () => api.staff.shifts({ staffId }) },
    zones: { queryKey: qk.iot.zones({ eventId }), queryFn: () => api.iot.zones({ eventId }) },
  })
}

/** Creates a shift and refreshes staff and shift lists. */
export function useAssignShift() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: (input: ShiftInput) => api.staff.assignShift(input, actorId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.staff.all })
      toast.success('Đã phân công ca')
    },
    onError: (error) => toast.error(error.message),
  })
}

/** Reports an incident as the signed-in user (recorded in the audit log). */
export function useReportIncident() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: (input: IncidentInput) => {
      if (!actorId) return Promise.reject(new Error('Bạn cần đăng nhập để báo sự cố'))
      return api.staff.reportIncident(input, actorId)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.audit.all })
      toast.success('Đã gửi báo cáo sự cố')
    },
    onError: (error) => toast.error(error.message),
  })
}
