import type { ReactNode } from 'react'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import type { CombinedData, CombinedQueries, Specs } from '@/lib/query/useCombinedQueries'

interface QueryGateProps<S extends Specs> {
  state: CombinedQueries<S>
  children: (data: CombinedData<S>) => ReactNode
}

/** Shows loading / error for a combined query state (see useCombinedQueries) and renders `children` once all data is there. */
export function QueryGate<S extends Specs>({ state, children }: QueryGateProps<S>) {
  if (state.isError) return <ErrorState error={state.error} onRetry={state.refetch} />
  if (!state.data) return <LoadingState />
  return <>{children(state.data)}</>
}
