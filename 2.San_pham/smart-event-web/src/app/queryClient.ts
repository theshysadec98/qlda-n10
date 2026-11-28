import { MutationCache, QueryClient } from '@tanstack/react-query'
import { apiMode, qk, type ApiMode } from '@/api'

/** Http mode: how often IoT data (and the staffing suggestions computed from it) is refetched. */
export const IOT_POLL_MS = 3000

/**
 * App-wide query client: data stays fresh for 30 s, one retry, no refetch on window focus.
 *
 * In http mode there is no in-browser change feed (`subscribeToDataChanges` is a no-op), so the client itself keeps
 * the mock's behaviour: every successful mutation refreshes all queries, and IoT queries (`qk.iot.*`, which include
 * the alert bell) plus AI staffing poll every {@link IOT_POLL_MS} to pick up readings sent by any browser.
 */
export function createQueryClient(mode: ApiMode = apiMode): QueryClient {
  const http = mode === 'http'
  const client: QueryClient = new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    },
    mutationCache: http
      ? new MutationCache({ onSuccess: () => void client.invalidateQueries() })
      : undefined,
  })
  if (http) {
    client.setQueryDefaults(qk.iot.all, { refetchInterval: IOT_POLL_MS })
    client.setQueryDefaults(['ai', 'staffing'], { refetchInterval: IOT_POLL_MS })
  }
  return client
}
