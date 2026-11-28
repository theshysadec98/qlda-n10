import { useQueries, type QueryKey } from '@tanstack/react-query'

/** One query of a combined group: a key and a fetcher. */
export interface QuerySpec<T> {
  queryKey: QueryKey
  queryFn: () => Promise<T>
}

/** A named group of queries. */
export type Specs = Record<string, QuerySpec<unknown>>

/** Resolved data of a group of specs, keyed like the specs. */
export type CombinedData<S extends Specs> = {
  [K in keyof S]: S[K] extends QuerySpec<infer T> ? T : never
}

export interface CombinedQueries<S extends Specs> {
  /** Present only once every query has succeeded. */
  data: CombinedData<S> | undefined
  /** Some query is still loading and none has failed. */
  isLoading: boolean
  isError: boolean
  /** First error, if any. */
  error: unknown
  /** Refetches every query of the group. */
  refetch: () => void
}

/**
 * Runs several independent queries as one unit: `data` (keyed like `specs`) appears when all
 * succeeded; any failure sets `isError`. Use it for pages that need several resources at once:
 * `useCombinedQueries({ tickets: {queryKey: qk.tickets.list(p), queryFn: () => api.tickets.list(p)}, ... })`.
 * Specs must keep the same keys between renders.
 */
export function useCombinedQueries<S extends Specs>(specs: S): CombinedQueries<S> {
  const keys = Object.keys(specs)
  return useQueries({
    queries: keys.map((key) => {
      const spec = specs[key]
      return { queryKey: spec?.queryKey ?? [key], queryFn: spec?.queryFn ?? (() => Promise.reject(new Error(key))) }
    }),
    combine: (results): CombinedQueries<S> => {
      const failed = results.find((r) => r.isError)
      const ready = results.every((r) => r.isSuccess)
      return {
        // Keys and result order are the same by construction; TS cannot see that through useQueries.
        data: ready ? (Object.fromEntries(keys.map((key, i) => [key, results[i]?.data])) as CombinedData<S>) : undefined,
        isLoading: !failed && results.some((r) => r.isPending),
        isError: failed !== undefined,
        error: failed?.error,
        refetch: () => results.forEach((r) => void r.refetch()),
      }
    },
  })
}
