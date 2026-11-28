import { QueryClient } from '@tanstack/react-query'
import { render, type RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createMemoryRouter, MemoryRouter, Route, RouterProvider, Routes } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { appRoutes, DATA_ROUTER_FUTURE, ROUTER_FUTURE } from '@/app/router'
import type { User } from '@/domain'
import { DEFAULT_EVENT_ID, useSession } from '@/stores/session'

export interface RenderOptions {
  /** Initial URL, default `/`. */
  route?: string
  /** Route pattern `ui` is mounted at (e.g. `/events/:id`) so `useParams` works. Default: any path. */
  path?: string
  /** Logged-in user; omit for a logged-out session. */
  user?: User
  eventId?: string
}

export interface ProvidersRenderResult extends RenderResult {
  queryClient: QueryClient
}

/** Query client for tests: no retries, so failures surface immediately. */
function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
}

function presetSession({ user, eventId = DEFAULT_EVENT_ID }: RenderOptions): void {
  useSession.setState({ user: user ?? null, eventId })
}

/**
 * Renders `ui` inside the app providers (React Query, tooltips, toasts) and a memory router, with the
 * session preset. Use for components and single pages.
 */
export function renderWithProviders(
  ui: ReactElement,
  options: RenderOptions = {},
): ProvidersRenderResult {
  presetSession(options)
  const queryClient = createTestQueryClient()
  const result = render(
    <AppProviders queryClient={queryClient}>
      <MemoryRouter initialEntries={[options.route ?? '/']} future={ROUTER_FUTURE}>
        <Routes>
          <Route path={options.path ?? '*'} element={ui} />
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  )
  return { ...result, queryClient }
}

/** Renders the whole app route tree (guards, layout, lazy pages) at `route`. */
export function renderApp(options: RenderOptions = {}): ProvidersRenderResult {
  presetSession(options)
  const queryClient = createTestQueryClient()
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [options.route ?? '/'],
    future: DATA_ROUTER_FUTURE,
  })
  const result = render(
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} future={ROUTER_FUTURE} />
    </AppProviders>,
  )
  return { ...result, queryClient }
}
