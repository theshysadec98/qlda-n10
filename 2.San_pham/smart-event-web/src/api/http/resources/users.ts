import type { User } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /users` (admin only on the server; the login page uses the public `/auth/demo-users`). */
export const users = (http: HttpClient): Api['users'] => ({
  list: (params) => http.get<User[]>('/users', { ...params }),
  get: (id) => http.get<User>(`/users/${seg(id)}`),
})
