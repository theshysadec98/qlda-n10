import { api, qk } from '@/api'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'

/** All users and the whole audit log (newest first): what the admin tabs render. */
export function useAdminData() {
  return useCombinedQueries({
    users: { queryKey: qk.users.list(), queryFn: () => api.users.list({}) },
    logs: { queryKey: qk.audit.list(), queryFn: () => api.audit.list({}) },
  })
}
