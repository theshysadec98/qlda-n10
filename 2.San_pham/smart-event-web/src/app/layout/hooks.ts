import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, qk, resetDemoData } from '@/api'
import { DEFAULT_EVENT_ID, useSession } from '@/stores/session'

/** All events, for the top-bar event switcher. */
export function useEvents() {
  return useQuery({ queryKey: qk.events.list(), queryFn: () => api.events.list({}) })
}

/**
 * Reseeds the demo data (in the browser, or `POST /system/reset` in http mode), selects the default event and
 * resets every cached query (refetching the ones on screen). A failed reset is reported and changes nothing.
 */
export function useResetDemoData(): () => Promise<void> {
  const queryClient = useQueryClient()
  const setEvent = useSession((s) => s.setEvent)
  return async () => {
    try {
      await resetDemoData()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không đặt lại được dữ liệu demo')
      return
    }
    setEvent(DEFAULT_EVENT_ID)
    await queryClient.resetQueries()
    toast.success('Đã đặt lại dữ liệu demo')
  }
}
