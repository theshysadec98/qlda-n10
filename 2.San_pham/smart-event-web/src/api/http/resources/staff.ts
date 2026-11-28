import type { AuditLog, Shift, Staff } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /staff`, `GET/POST /shifts`, `POST /incidents` (the reporter is the token's subject). */
export const staff = (http: HttpClient): Api['staff'] => ({
  list: (params) => http.get<Staff[]>('/staff', { ...params }),
  get: (id) => http.get<Staff>(`/staff/${seg(id)}`),
  shifts: (params) => http.get<Shift[]>('/shifts', { ...params }),
  assignShift: (input) => http.post<Shift>('/shifts', input),
  reportIncident: (input) => http.post<AuditLog>('/incidents', input),
})
