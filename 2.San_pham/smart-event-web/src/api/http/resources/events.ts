import type { Event } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET/POST /events` (the actor is the token's subject). */
export const events = (http: HttpClient): Api['events'] => ({
  list: (params) => http.get<Event[]>('/events', { ...params }),
  get: (id) => http.get<Event>(`/events/${seg(id)}`),
  create: (input) => http.post<Event>('/events', input),
})
