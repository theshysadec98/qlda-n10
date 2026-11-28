import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { api, qk } from '@/api'
import type { CheckInInput } from '@/api/types'
import type { CheckInMethod } from '@/domain'
import type { CheckInResult } from '@/lib/domain/checkin'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'
import { useSession } from '@/stores/session'
import { signalResult, type Gate } from './lib'

/** How long a result stays on screen before it clears itself. */
export const RESULT_TTL_MS = 4000

/** Everything the check-in screen reads for one event: tickets, check-ins, attendees (names) and ticket types. */
export function useCheckInData(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    tickets: { queryKey: qk.tickets.list(p), queryFn: () => api.tickets.list(p) },
    checkIns: { queryKey: qk.checkins.list(p), queryFn: () => api.checkins.list(p) },
    attendees: { queryKey: qk.attendees.list(p), queryFn: () => api.attendees.list(p) },
    types: { queryKey: qk.tickets.ticketTypes(p), queryFn: () => api.tickets.ticketTypes(p) },
  })
}

/** The latest submitted check-in: what was sent and what the API answered. */
export interface CheckInOutcome {
  seq: number
  code: string
  method: CheckInMethod
  gate: Gate
  result: CheckInResult & { checkIn?: { at: string } }
}

/**
 * Submits codes for the current event/gate/staff and keeps the latest outcome, which clears after
 * `RESULT_TTL_MS` or when the next code is submitted. API failures become a toast, never an exception.
 */
export function useCheckInFlow(eventId: string, gate: Gate) {
  const queryClient = useQueryClient()
  const user = useSession((s) => s.user)
  const [outcome, setOutcome] = useState<CheckInOutcome | null>(null)
  const seq = useRef(0)
  const mutation = useMutation({
    mutationFn: (input: CheckInInput) => api.checkins.checkIn(input, user?.id),
    onSuccess: () => {
      for (const key of [qk.checkins.all, qk.tickets.all]) void queryClient.invalidateQueries({ queryKey: key })
    },
  })

  useEffect(() => {
    if (!outcome) return
    const timer = setTimeout(() => setOutcome(null), RESULT_TTL_MS)
    return () => clearTimeout(timer)
  }, [outcome])

  const { mutateAsync } = mutation
  const staffId = user ? (user.staffId ?? user.id) : ''
  const submit = useCallback(
    async (code: string, method: CheckInMethod) => {
      setOutcome(null)
      try {
        const result = await mutateAsync({ code, eventId, method, gate, staffId })
        setOutcome({ seq: ++seq.current, code, method, gate, result })
        signalResult(result.ok)
      } catch {
        toast.error('Không thể check-in lúc này, vui lòng thử lại')
      }
    },
    [mutateAsync, eventId, gate, staffId],
  )

  return { submit, outcome, pending: mutation.isPending }
}
