import { createHttpAuth, createMockAuth, type AuthApi } from './auth'
import { createHttpClient } from './http/client'
import { createHttpApi } from './http'
import { mockApi } from './mock'
import { resetDb, subscribe, type DataChange } from './mock/store'
import type { Api } from './types'

export type ApiMode = 'mock' | 'http'

/** `VITE_API_MODE`: `mock` (default, in-browser demo data) or `http` (the Spring Boot backend). */
export const apiMode: ApiMode = import.meta.env.VITE_API_MODE === 'http' ? 'http' : 'mock'

/** Backend base URL in http mode (`VITE_API_BASE_URL`). */
export const apiBaseUrl: string = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

/** How the http client reads the session token and reacts to a 401; set once by the session store. */
export interface HttpAuthHandlers {
  getToken: () => string | null
  onUnauthorized: () => void
}

let handlers: HttpAuthHandlers = { getToken: () => null, onUnauthorized: () => {} }

/** Connects the http client to the session (token + 401 handling). No effect in mock mode. */
export function configureHttpAuth(next: HttpAuthHandlers): void {
  handlers = next
}

const getToken = () => handlers.getToken()
const onUnauthorized = () => handlers.onUnauthorized()

/** The API the UI uses: the in-memory mock or the REST backend, chosen by {@link apiMode}. */
export const api: Api = apiMode === 'http' ? createHttpApi(apiBaseUrl, getToken, onUnauthorized) : mockApi

/** Pre-login calls (login cards, demo login). */
export const auth: AuthApi = apiMode === 'http' ? createHttpAuth(apiBaseUrl) : createMockAuth(mockApi)

export { qk } from './queryKeys'
export type { Api } from './types'
export type { DemoUser, LoginResult } from './auth'
export { ApiError, NETWORK_ERROR_MESSAGE } from './http/client'
export type { DataChange }

/**
 * Demo only: replaces all data with a fresh seed. Mock mode reseeds the browser store synchronously; http mode
 * calls `POST /system/reset` (admin/organizer).
 */
export async function resetDemoData(): Promise<void> {
  if (apiMode === 'http') {
    await createHttpClient({ baseUrl: apiBaseUrl, getToken, onUnauthorized }).post<undefined>('/system/reset')
    return
  }
  resetDb()
}

/**
 * Mock mode: calls `listener` after every data change (mutations, simulators, reset) with its scope (`iot` for
 * simulator readings only). Http mode: no-op (IoT queries poll instead, see `createQueryClient`). Returns the
 * unsubscribe.
 */
export function subscribeToDataChanges(listener: (change: DataChange) => void): () => void {
  return apiMode === 'http' ? () => {} : subscribe(listener)
}
