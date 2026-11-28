import type { AuditLog } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /audit-logs` (newest first). */
export const audit = (http: HttpClient): Api['audit'] => ({
  list: (params) => http.get<AuditLog[]>('/audit-logs', { ...params }),
  get: (id) => http.get<AuditLog>(`/audit-logs/${seg(id)}`),
})
