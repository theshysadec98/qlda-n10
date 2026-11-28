import type { Order, Ticket } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /orders`, `POST /orders/purchase` → `{order, tickets}`. */
export const orders = (http: HttpClient): Api['orders'] => ({
  list: (params) => http.get<Order[]>('/orders', { ...params }),
  get: (id) => http.get<Order>(`/orders/${seg(id)}`),
  purchase: (input) => http.post<{ order: Order; tickets: Ticket[] }>('/orders/purchase', input),
})
