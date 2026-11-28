import type { CheckIn } from '@/domain'
import type { CheckInResult } from '@/lib/domain/checkin'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET/POST /checkins`; an invalid ticket is a 200 `{ok: false, reason}`, never a rejection. */
export const checkins = (http: HttpClient): Api['checkins'] => ({
  list: (params) => http.get<CheckIn[]>('/checkins', { ...params }),
  get: (id) => http.get<CheckIn>(`/checkins/${seg(id)}`),
  checkIn: (input) => http.post<CheckInResult & { checkIn?: CheckIn }>('/checkins', input),
})
