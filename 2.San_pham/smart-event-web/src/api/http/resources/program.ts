import type { Room, Session, Speaker } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET/PUT /sessions`, `GET /rooms`, `GET /speakers`. */
export const program = (http: HttpClient): Api['program'] => ({
  list: (params) => http.get<Session[]>('/sessions', { ...params }),
  get: (id) => http.get<Session>(`/sessions/${seg(id)}`),
  rooms: (params) => http.get<Room[]>('/rooms', { ...params }),
  speakers: () => http.get<Speaker[]>('/speakers'),
  upsertSession: (input) => http.put<Session>('/sessions', input),
})
