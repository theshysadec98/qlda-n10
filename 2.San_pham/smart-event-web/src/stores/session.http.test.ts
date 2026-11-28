import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { demoUser } from '@/test/fixtures'

const KEY = 'smartevent.session'
const BASE = 'http://api.test/api/v1'

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>

/** The session module (and the API it uses) loaded in http mode. */
async function loadHttpSession() {
  vi.resetModules()
  vi.stubEnv('VITE_API_MODE', 'http')
  vi.stubEnv('VITE_API_BASE_URL', BASE)
  const session = await import('./session')
  const { api, apiMode } = await import('@/api')
  return { ...session, api, apiMode }
}

function stored(state: unknown): void {
  localStorage.setItem(KEY, JSON.stringify({ state, version: 1 }))
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  localStorage.clear()
  fetchMock = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('session in http mode', () => {
  it('login posts demo-login, stores the token and the returned user, and persists both', async () => {
    const { useSession, apiMode } = await loadHttpSession()
    const user = demoUser('vendor')
    fetchMock.mockResolvedValueOnce(json(200, { token: 'jwt-1', user }))

    await useSession.getState().login('u-vendor')

    expect(apiMode).toBe('http')
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe(`${BASE}/auth/demo-login`)
    expect(init?.body).toBe('{"userId":"u-vendor"}')
    expect(useSession.getState()).toMatchObject({ user, token: 'jwt-1' })
    expect(JSON.parse(localStorage.getItem(KEY)!).state).toMatchObject({ token: 'jwt-1', user: { id: user.id } })
  })

  it('sends the stored token as bearer on API calls', async () => {
    const { useSession, api } = await loadHttpSession()
    useSession.setState({ user: demoUser('organizer'), token: 'jwt-2' })
    fetchMock.mockResolvedValueOnce(json(200, []))

    await api.events.list({})

    expect(fetchMock.mock.calls[0]![1]?.headers).toMatchObject({ Authorization: 'Bearer jwt-2' })
  })

  it('a rehydrated user without a token is logged out', async () => {
    stored({ user: demoUser('staff'), eventId: 'e2' })
    const { useSession } = await loadHttpSession()

    await useSession.persist.rehydrate()

    expect(useSession.getState().user).toBeNull()
    expect(useSession.getState().eventId).toBe('e2')
  })

  it('a rehydrated user with its token stays logged in', async () => {
    stored({ user: demoUser('staff'), token: 'jwt-3', eventId: 'e1' })
    const { useSession } = await loadHttpSession()

    await useSession.persist.rehydrate()

    expect(useSession.getState()).toMatchObject({ user: { role: 'staff' }, token: 'jwt-3' })
  })

  it('a 401 (expired token) logs the session out', async () => {
    const { useSession, api } = await loadHttpSession()
    useSession.setState({ user: demoUser('organizer'), token: 'expired' })
    fetchMock.mockResolvedValueOnce(json(401, { status: 401, detail: 'Phiên đăng nhập không hợp lệ' }))

    await expect(api.events.list({})).rejects.toThrow('Phiên đăng nhập không hợp lệ')

    expect(useSession.getState()).toMatchObject({ user: null, token: null })
  })

  it('logout clears the token', async () => {
    const { useSession } = await loadHttpSession()
    useSession.setState({ user: demoUser('admin'), token: 'jwt-4' })

    useSession.getState().logout()

    expect(useSession.getState()).toMatchObject({ user: null, token: null })
  })
})
