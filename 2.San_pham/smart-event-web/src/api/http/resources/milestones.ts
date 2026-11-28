import type { Milestone } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /milestones`. */
export const milestones = (http: HttpClient): Api['milestones'] => ({
  list: (params) => http.get<Milestone[]>('/milestones', { ...params }),
  get: (id) => http.get<Milestone>(`/milestones/${seg(id)}`),
})
