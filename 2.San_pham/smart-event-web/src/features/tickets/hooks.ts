import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { PurchaseInput } from '@/api/types'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'
import { useSession } from '@/stores/session'

/** Organizer view: ticket types, discount codes, orders and the attendees the orders refer to. */
export function useTicketAdminData(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    types: { queryKey: qk.tickets.ticketTypes(p), queryFn: () => api.tickets.ticketTypes(p) },
    codes: { queryKey: qk.tickets.discountCodes(p), queryFn: () => api.tickets.discountCodes(p) },
    orders: { queryKey: qk.orders.list(p), queryFn: () => api.orders.list(p) },
    attendees: { queryKey: qk.attendees.list(p), queryFn: () => api.attendees.list(p) },
  })
}

/** Attendee view: what can be bought plus the attendee's own tickets. */
export function useMyTicketData(eventId: string, attendeeId: string) {
  const p = { eventId }
  const mine = { eventId, attendeeId }
  return useCombinedQueries({
    types: { queryKey: qk.tickets.ticketTypes(p), queryFn: () => api.tickets.ticketTypes(p) },
    codes: { queryKey: qk.tickets.discountCodes(p), queryFn: () => api.tickets.discountCodes(p) },
    tickets: { queryKey: qk.tickets.list(mine), queryFn: () => api.tickets.list(mine) },
  })
}

/** Simulated payment: creates the order and tickets. Failures (sold out, bad code) are left to the caller to show inline. */
export function usePurchase() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: (input: PurchaseInput) => api.orders.purchase(input, actorId),
    onSuccess: ({ tickets }) => {
      for (const key of [qk.tickets.all, qk.orders.all, qk.budget.all]) void queryClient.invalidateQueries({ queryKey: key })
      toast.success(`Thanh toán (mô phỏng) thành công: ${tickets.length} vé đã được phát hành`)
    },
  })
}

/** The `?tab=` search param limited to `values` (first value when missing or unknown), like the event detail page. */
export function useTabParam<T extends string>(values: readonly T[], fallback: T): [T, (tab: T) => void] {
  const [search, setSearch] = useSearchParams()
  const tab = values.find((v) => v === search.get('tab')) ?? fallback
  return [tab, (next) => setSearch({ tab: next }, { replace: true })]
}
