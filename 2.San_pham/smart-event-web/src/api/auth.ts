import type { Role, User } from '@/domain'
import { createHttpClient } from './http/client'
import type { Api } from './types'

/** A login card: who a visitor can log in as (no contact details or linked profile ids). */
export interface DemoUser {
  id: string
  name: string
  role: Role
  avatarUrl?: string
}

/** Outcome of a demo login; `token` is null in mock mode (no server to authenticate against). */
export interface LoginResult {
  user: User
  token: string | null
}

/** Public, pre-login part of the API: list the demo users and log in as one. */
export interface AuthApi {
  demoUsers(): Promise<DemoUser[]>
  login(userId: string): Promise<LoginResult>
}

function toDemoUser({ id, name, role, avatarUrl }: Pick<User, 'id' | 'name' | 'role' | 'avatarUrl'>): DemoUser {
  return avatarUrl ? { id, name, role, avatarUrl } : { id, name, role }
}

/** Mock mode: reads the in-browser users; login needs no token. */
export function createMockAuth(api: Api): AuthApi {
  return {
    demoUsers: async () => (await api.users.list({})).map(toDemoUser),
    login: async (userId) => ({ user: await api.users.get(userId), token: null }),
  }
}

/** Http mode: `GET /auth/demo-users` and `POST /auth/demo-login` → `{token, user}` (both public, no bearer). */
export function createHttpAuth(baseUrl: string): AuthApi {
  const http = createHttpClient({ baseUrl, getToken: () => null, onUnauthorized: () => {} })
  return {
    demoUsers: () => http.get<DemoUser[]>('/auth/demo-users'),
    login: async (userId) => {
      const { token, user } = await http.post<{ token: string; user: User }>('/auth/demo-login', { userId })
      return { token, user }
    },
  }
}
