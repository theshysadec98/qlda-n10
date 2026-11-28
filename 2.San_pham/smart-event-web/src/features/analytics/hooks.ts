import { useMutation } from '@tanstack/react-query'
import { api, qk } from '@/api'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'

/** Everything the organizer charts are shaped from. */
export function useAnalyticsData(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    attendees: { queryKey: qk.attendees.list(p), queryFn: () => api.attendees.list(p) },
    tickets: { queryKey: qk.tickets.list(p), queryFn: () => api.tickets.list(p) },
    ticketTypes: { queryKey: qk.tickets.ticketTypes(p), queryFn: () => api.tickets.ticketTypes(p) },
    orders: { queryKey: qk.orders.list(p), queryFn: () => api.orders.list(p) },
    checkins: { queryKey: qk.checkins.list(p), queryFn: () => api.checkins.list(p) },
    feedback: { queryKey: qk.feedback.list(p), queryFn: () => api.feedback.list(p) },
  })
}

/** (Simulated) AI attendance forecast: predicted vs actual registrations. */
export function useForecast(eventId: string) {
  return useCombinedQueries({
    forecast: { queryKey: qk.ai.forecast(eventId), queryFn: () => api.ai.forecastAttendance(eventId) },
  })
}

/** (Simulated) AI staffing suggestions plus the zones for their names; iot ticks refresh the suggestions. */
export function useStaffingSuggestions(eventId: string) {
  return useCombinedQueries({
    suggestions: { queryKey: qk.ai.staffing(eventId), queryFn: () => api.ai.suggestStaffing(eventId) },
    zones: { queryKey: qk.iot.zones({ eventId }), queryFn: () => api.iot.zones({ eventId }) },
  })
}

/** Asks the (simulated) AI assistant one question. */
export function useAskAssistant(eventId: string) {
  return useMutation({ mutationFn: (question: string) => api.ai.chat(eventId, question) })
}
