import type { PlanTask } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /tasks`, `PATCH /tasks/{id}/status`. */
export const tasks = (http: HttpClient): Api['tasks'] => ({
  list: (params) => http.get<PlanTask[]>('/tasks', { ...params }),
  get: (id) => http.get<PlanTask>(`/tasks/${seg(id)}`),
  updateStatus: (id, status) => http.patch<PlanTask>(`/tasks/${seg(id)}/status`, { status }),
})
