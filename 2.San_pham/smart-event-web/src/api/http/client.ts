/** Message of every request that never reached the server (backend down, CORS, DNS…). */
export const NETWORK_ERROR_MESSAGE = 'Không kết nối được máy chủ'
/** Used when an error response carries no ProblemDetail `detail`. */
export const UNAUTHORIZED_MESSAGE = 'Phiên đăng nhập đã hết hạn'

/**
 * A failed API call. `message` is the server's Vietnamese ProblemDetail `detail`; `status` is the HTTP status
 * (0 when the server could not be reached); `errors` holds per-field validation messages of a 400.
 */
export class ApiError extends Error {
  readonly status: number
  readonly errors?: Record<string, string>

  constructor(message: string, status: number, errors?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    if (errors) this.errors = errors
  }
}

/** Query-string values; `undefined`/`null` entries are left out. */
export type Query = Record<string, string | number | boolean | undefined | null>

export interface HttpClientOptions {
  /** e.g. `http://localhost:8080/api/v1` (a trailing slash is ignored). */
  baseUrl: string
  /** Bearer token of the session, or null when logged out. */
  getToken: () => string | null
  /** Called on every 401 (expired/invalid token) before the call rejects. */
  onUnauthorized: () => void
}

export interface HttpClient {
  get<T>(path: string, query?: Query): Promise<T>
  post<T>(path: string, body?: unknown): Promise<T>
  put<T>(path: string, body?: unknown): Promise<T>
  patch<T>(path: string, body?: unknown): Promise<T>
}

/** `baseUrl + path` plus the defined `query` entries, URL-encoded. */
export function buildUrl(baseUrl: string, path: string, query: Query = {}): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) params.append(key, String(value))
  }
  const search = params.toString()
  return `${baseUrl.replace(/\/+$/, '')}${path}${search ? `?${search}` : ''}`
}

/** Encodes one path segment (ids come from the UI and the URL). */
export const seg = (value: string): string => encodeURIComponent(value)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stringErrors(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) return undefined
  const entries = Object.entries(value).filter((e): e is [string, string] => typeof e[1] === 'string')
  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

/** Turns an error response (RFC 9457 ProblemDetail) into an {@link ApiError}. */
async function toApiError(response: Response): Promise<ApiError> {
  const body = await readJson(response)
  const detail = isRecord(body) && typeof body.detail === 'string' && body.detail ? body.detail : undefined
  const fallback = response.status === 401 ? UNAUTHORIZED_MESSAGE : `Lỗi máy chủ (${response.status})`
  return new ApiError(detail ?? fallback, response.status, isRecord(body) ? stringErrors(body.errors) : undefined)
}

/**
 * JSON-over-fetch client of the Spring Boot API: bearer token on every call, ProblemDetail → `ApiError(detail)`,
 * network failure → `ApiError('Không kết nối được máy chủ', 0)`, 401 → `onUnauthorized()` then reject.
 * A 204/empty body resolves with `undefined`.
 */
export function createHttpClient({ baseUrl, getToken, onUnauthorized }: HttpClientOptions): HttpClient {
  async function request<T>(method: string, path: string, query?: Query, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`

    let response: Response
    try {
      response = await fetch(buildUrl(baseUrl, path, query), {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new ApiError(NETWORK_ERROR_MESSAGE, 0)
    }

    if (response.status === 401) onUnauthorized()
    if (!response.ok) throw await toApiError(response)
    return (await readJson(response)) as T
  }

  return {
    get: (path, query) => request('GET', path, query),
    post: (path, body) => request('POST', path, undefined, body),
    put: (path, body) => request('PUT', path, undefined, body),
    patch: (path, body) => request('PATCH', path, undefined, body),
  }
}
