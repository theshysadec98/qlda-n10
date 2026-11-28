import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { BudgetItemInput } from '@/api/types'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'
import { useSession } from '@/stores/session'

/** Budget items and incomes of an event (same keys as the dashboard, so both stay in sync). */
export function useBudgetData(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    items: { queryKey: qk.budget.list(p), queryFn: () => api.budget.list(p) },
    incomes: { queryKey: qk.budget.incomes(p), queryFn: () => api.budget.incomes(p) },
  })
}

/** Creates or updates a budget item. Dashboard and analytics read `qk.budget.*`, so invalidating `qk.budget.all` refreshes them too. */
export function useUpsertBudgetItem() {
  const queryClient = useQueryClient()
  const actorId = useSession((s) => s.user?.id)
  return useMutation({
    mutationFn: (input: BudgetItemInput) => api.budget.upsertItem(input, actorId),
    onSuccess: (_item, input) => {
      void queryClient.invalidateQueries({ queryKey: qk.budget.all })
      void queryClient.invalidateQueries({ queryKey: qk.audit.all })
      toast.success(input.id ? 'Đã cập nhật hạng mục' : 'Đã thêm hạng mục')
    },
    onError: (error) => toast.error(error.message),
  })
}
