import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { demoUser } from '@/test/fixtures'

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>

/** Testing helpers and pages loaded with `VITE_API_MODE=http` (fresh module graph). */
async function loadHttpApp() {
  vi.resetModules()
  vi.stubEnv('VITE_API_MODE', 'http')
  vi.stubEnv('VITE_API_BASE_URL', 'http://api.test/api/v1')
  const [rtl, render, dashboard, session] = await Promise.all([
    import('@testing-library/react'),
    import('@/test/render'),
    import('@/features/dashboard/pages/DashboardPage'),
    import('@/stores/session'),
  ])
  return { ...rtl, ...render, ...dashboard, ...session }
}

beforeEach(() => {
  localStorage.clear()
  fetchMock = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(async () => {
  const { cleanup } = await import('@testing-library/react')
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('http mode', () => {
  it('backend down: the dashboard shows ErrorState "Không kết nối được máy chủ" with a retry button', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    const { renderWithProviders, DashboardPage, screen } = await loadHttpApp()

    renderWithProviders(<DashboardPage />, { user: demoUser('organizer') })

    const alerts = await screen.findAllByRole('alert')
    expect(alerts[0]).toHaveTextContent('Không kết nối được máy chủ')
    expect(screen.getAllByRole('button', { name: /Thử lại/ }).length).toBeGreaterThan(0)
  })

  it('backend down: the login page shows the error instead of the role cards', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    const { renderApp, screen } = await loadHttpApp()

    renderApp({ route: '/login' })

    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ')
  })

  it('expired token (401): logs out, returns to /login and says the session expired', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/auth/demo-users')) {
        return new Response(JSON.stringify([{ id: 'u-organizer', name: 'Nguyễn Thu Hà', role: 'organizer' }]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(JSON.stringify({ status: 401, detail: 'Phiên đăng nhập không hợp lệ' }), {
        status: 401,
        headers: { 'Content-Type': 'application/problem+json' },
      })
    })
    const { renderApp, screen, useSession, SESSION_EXPIRED_MESSAGE } = await loadHttpApp()
    useSession.setState({ token: 'expired' })

    renderApp({ route: '/dashboard', user: demoUser('organizer') })

    expect(await screen.findByRole('heading', { name: 'Đăng nhập demo' })).toBeInTheDocument()
    expect(await screen.findByText(SESSION_EXPIRED_MESSAGE)).toBeInTheDocument()
    expect(useSession.getState()).toMatchObject({ user: null, token: null })
  })
})
