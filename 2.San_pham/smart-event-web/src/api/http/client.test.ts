import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, buildUrl, createHttpClient, NETWORK_ERROR_MESSAGE } from './client'

const BASE = 'http://api.test/api/v1'

function json(status: number, body: unknown, contentType = 'application/json'): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': contentType } })
}

function setup(token: string | null = 'tok') {
  const fetchMock = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', fetchMock)
  const onUnauthorized = vi.fn()
  const http = createHttpClient({ baseUrl: BASE, getToken: () => token, onUnauthorized })
  return { fetchMock, onUnauthorized, http }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('buildUrl', () => {
  it('skips undefined and null params and encodes the rest', () => {
    expect(buildUrl(BASE, '/tickets', { eventId: 'e 1', attendeeId: undefined, status: null, limit: 3, done: false })).toBe(
      `${BASE}/tickets?eventId=e+1&limit=3&done=false`,
    )
  })

  it('omits the query string when nothing is defined and ignores a trailing slash on the base', () => {
    expect(buildUrl(`${BASE}/`, '/events', { status: undefined })).toBe(`${BASE}/events`)
  })
})

describe('createHttpClient', () => {
  it('sends the bearer token and JSON body, and parses the JSON response', async () => {
    const { fetchMock, http } = setup('abc')
    fetchMock.mockResolvedValue(json(200, { id: 'x' }))

    await expect(http.post('/orders/purchase', { a: 1 })).resolves.toEqual({ id: 'x' })

    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe(`${BASE}/orders/purchase`)
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe('{"a":1}')
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer abc', 'Content-Type': 'application/json' })
  })

  it('sends no Authorization header when logged out', async () => {
    const { fetchMock, http } = setup(null)
    fetchMock.mockResolvedValue(json(200, []))

    await http.get('/auth/demo-users')

    expect(fetchMock.mock.calls[0]![1]?.headers).not.toHaveProperty('Authorization')
  })

  it('turns a ProblemDetail into an Error with its Vietnamese detail (409 Hết vé)', async () => {
    const { fetchMock, http, onUnauthorized } = setup()
    fetchMock.mockResolvedValue(
      json(409, { type: 'about:blank', title: 'Conflict', status: 409, detail: 'Hết vé' }, 'application/problem+json'),
    )

    const error = await http.post('/orders/purchase', {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(Error)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).message).toBe('Hết vé')
    expect((error as ApiError).status).toBe(409)
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('keeps the field errors of a validation ProblemDetail', async () => {
    const { fetchMock, http } = setup()
    fetchMock.mockResolvedValue(
      json(400, { status: 400, detail: 'Dữ liệu không hợp lệ', errors: { name: 'Tên không được trống' } }),
    )

    const error = (await http.put('/budget-items', {}).catch((e: unknown) => e)) as ApiError

    expect(error.message).toBe('Dữ liệu không hợp lệ')
    expect(error.errors).toEqual({ name: 'Tên không được trống' })
  })

  it('calls onUnauthorized on a 401 and rejects with its detail (expired token)', async () => {
    const { fetchMock, http, onUnauthorized } = setup('expired')
    fetchMock.mockResolvedValue(json(401, { status: 401, detail: 'Phiên đăng nhập không hợp lệ' }))

    await expect(http.get('/events')).rejects.toThrow('Phiên đăng nhập không hợp lệ')

    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('rejects with "Không kết nối được máy chủ" when the server cannot be reached', async () => {
    const { fetchMock, http, onUnauthorized } = setup()
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const error = (await http.get('/events').catch((e: unknown) => e)) as ApiError

    expect(error).toBeInstanceOf(Error)
    expect(error.message).toBe(NETWORK_ERROR_MESSAGE)
    expect(error.message).toBe('Không kết nối được máy chủ')
    expect(error.status).toBe(0)
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('resolves undefined for a 204', async () => {
    const { fetchMock, http } = setup()
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await expect(http.post('/readings', [])).resolves.toBeUndefined()
  })

  it('falls back to a generic message when an error has no ProblemDetail body', async () => {
    const { fetchMock, http } = setup()
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }))

    await expect(http.get('/events')).rejects.toThrow('Lỗi máy chủ (502)')
  })
})
