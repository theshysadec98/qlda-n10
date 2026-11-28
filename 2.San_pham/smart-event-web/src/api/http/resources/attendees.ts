import type { Attendee } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /attendees`, schedule toggle, bulk import (body = the rows as a JSON array). */
export const attendees = (http: HttpClient): Api['attendees'] => ({
  list: (params) => http.get<Attendee[]>('/attendees', { ...params }),
  get: (id) => http.get<Attendee>(`/attendees/${seg(id)}`),
  toggleSchedule: (attendeeId, sessionId) =>
    http.post<Attendee>(`/attendees/${seg(attendeeId)}/schedule/${seg(sessionId)}/toggle`),
  importMany: (eventId, rows) => http.post<Attendee[]>(`/events/${seg(eventId)}/attendees/import`, rows),
})
