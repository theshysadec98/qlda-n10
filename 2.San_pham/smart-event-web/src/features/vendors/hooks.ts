import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { DeliveryStatus } from '@/domain'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'
import { useSession } from '@/stores/session'

/**
 * Vendors, contracts and deliveries of the event. With `vendorId` the Api itself scopes every list to
 * that vendor (vendor portal); without it the organizer sees all vendors and the event's contracts.
 */
export function useVendorsData(eventId: string, vendorId?: string) {
  const vendorParams = { vendorId }
  const scope = { eventId, vendorId }
  return useCombinedQueries({
    vendors: { queryKey: qk.vendors.list(vendorParams), queryFn: () => api.vendors.list(vendorParams) },
    contracts: { queryKey: qk.vendors.contracts(scope), queryFn: () => api.vendors.contracts(scope) },
    deliveries: { queryKey: qk.vendors.deliveries(scope), queryFn: () => api.vendors.deliveries(scope) },
  })
}

/** Advances a delivery to `status` (recorded in the audit log) and refreshes vendor data. */
export function useUpdateDelivery() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: DeliveryStatus }) => api.vendors.updateDelivery(id, status, actorId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.vendors.all })
      toast.success('Đã cập nhật trạng thái giao hàng')
    },
    onError: (error) => toast.error(error.message),
  })
}
