import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { useCombinedQueries } from './useCombinedQueries'

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('useCombinedQueries', () => {
  it('is loading, then exposes typed data keyed like the specs', async () => {
    const { result } = renderHook(
      () =>
        useCombinedQueries({
          n: { queryKey: ['n'], queryFn: () => Promise.resolve(2) },
          s: { queryKey: ['s'], queryFn: () => Promise.resolve('x') },
        }),
      { wrapper },
    )
    expect(result.current).toMatchObject({ data: undefined, isLoading: true, isError: false })
    await waitFor(() => expect(result.current.data).toEqual({ n: 2, s: 'x' }))
    const total: number | undefined = result.current.data?.n
    expect(total).toBe(2)
    expect(result.current.isLoading).toBe(false)
  })

  it('reports the first failure without data and refetch recovers', async () => {
    let fail = true
    const { result } = renderHook(
      () =>
        useCombinedQueries({
          ok: { queryKey: ['ok'], queryFn: () => Promise.resolve(1) },
          flaky: { queryKey: ['flaky'], queryFn: () => (fail ? Promise.reject(new Error('Lỗi mạng')) : Promise.resolve(2)) },
        }),
      { wrapper },
    )
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toEqual(new Error('Lỗi mạng'))
    expect(result.current.data).toBeUndefined()
    expect(result.current.isLoading).toBe(false)

    fail = false
    act(() => result.current.refetch())
    await waitFor(() => expect(result.current.data).toEqual({ ok: 1, flaky: 2 }))
    expect(result.current.isError).toBe(false)
  })
})
