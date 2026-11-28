import type { Feedback } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET/POST /feedback` (an attendee always submits for itself: the server takes it from the token). */
export const feedback = (http: HttpClient): Api['feedback'] => ({
  list: (params) => http.get<Feedback[]>('/feedback', { ...params }),
  get: (id) => http.get<Feedback>(`/feedback/${seg(id)}`),
  submit: (input) => http.post<Feedback>('/feedback', input),
})
