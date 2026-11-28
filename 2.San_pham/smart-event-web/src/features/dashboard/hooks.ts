import { api, qk } from '@/api'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'

/** Cap of the AI recommendations list on the attendee dashboard. */
export const RECOMMENDATION_LIMIT = 3
/** Number of audit log lines on the admin dashboard. */
export const AUDIT_LIMIT = 8

/** Everything the organizer overview shows. Re-fetched whenever the mock data changes (e.g. a check-in). */
export function useOrganizerDashboard(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    tickets: { queryKey: qk.tickets.list(p), queryFn: () => api.tickets.list(p) },
    orders: { queryKey: qk.orders.list(p), queryFn: () => api.orders.list(p) },
    checkins: { queryKey: qk.checkins.list(p), queryFn: () => api.checkins.list(p) },
    budgetItems: { queryKey: qk.budget.list(p), queryFn: () => api.budget.list(p) },
    incomes: { queryKey: qk.budget.incomes(p), queryFn: () => api.budget.incomes(p) },
    attendees: { queryKey: qk.attendees.list(p), queryFn: () => api.attendees.list(p) },
    zones: { queryKey: qk.iot.zones(p), queryFn: () => api.iot.zones(p) },
    readings: { queryKey: qk.iot.readings(p), queryFn: () => api.iot.readings(p) },
    tasks: { queryKey: qk.tasks.list(p), queryFn: () => api.tasks.list(p) },
  })
}

/** Shifts of one staff member with the zones they are posted to. */
export function useStaffDashboard(eventId: string, staffId: string) {
  return useCombinedQueries({
    shifts: { queryKey: qk.staff.shifts({ staffId }), queryFn: () => api.staff.shifts({ staffId }) },
    zones: { queryKey: qk.iot.zones({ eventId }), queryFn: () => api.iot.zones({ eventId }) },
  })
}

/** Tickets, personal schedule and (simulated) AI session recommendations of one attendee. */
export function useAttendeeDashboard(eventId: string, attendeeId: string) {
  const scope = { eventId }
  const mine = { eventId, attendeeId }
  return useCombinedQueries({
    tickets: { queryKey: qk.tickets.list(mine), queryFn: () => api.tickets.list(mine) },
    ticketTypes: { queryKey: qk.tickets.ticketTypes(scope), queryFn: () => api.tickets.ticketTypes(scope) },
    attendee: { queryKey: qk.attendees.detail(attendeeId), queryFn: () => api.attendees.get(attendeeId) },
    sessions: { queryKey: qk.program.list(scope), queryFn: () => api.program.list(scope) },
    recommendations: {
      queryKey: qk.ai.recommend(attendeeId, RECOMMENDATION_LIMIT),
      queryFn: () => api.ai.recommendSessions(attendeeId, RECOMMENDATION_LIMIT),
    },
  })
}

/** Booth visits and benefit delivery of one sponsor. */
export function useSponsorDashboard(sponsorId: string) {
  const p = { sponsorId }
  return useCombinedQueries({
    visits: { queryKey: qk.sponsors.boothVisits(p), queryFn: () => api.sponsors.boothVisits(p) },
    benefits: { queryKey: qk.sponsors.benefits(p), queryFn: () => api.sponsors.benefits(p) },
  })
}

/** Contracts and deliveries of one vendor for the selected event. */
export function useVendorDashboard(eventId: string, vendorId: string) {
  const p = { eventId, vendorId }
  return useCombinedQueries({
    contracts: { queryKey: qk.vendors.contracts(p), queryFn: () => api.vendors.contracts(p) },
    deliveries: { queryKey: qk.vendors.deliveries(p), queryFn: () => api.vendors.deliveries(p) },
  })
}

/** Device health of the event plus the latest audit log entries. */
export function useAdminDashboard(eventId: string) {
  const devices = { eventId }
  const audit = { limit: AUDIT_LIMIT }
  const users = {}
  return useCombinedQueries({
    devices: { queryKey: qk.iot.list(devices), queryFn: () => api.iot.list(devices) },
    audit: { queryKey: qk.audit.list(audit), queryFn: () => api.audit.list(audit) },
    users: { queryKey: qk.users.list(users), queryFn: () => api.users.list(users) },
  })
}
