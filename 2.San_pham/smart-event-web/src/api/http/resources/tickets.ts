import type { DiscountCode, Ticket, TicketType } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /tickets`, `/ticket-types`, `/discount-codes`. */
export const tickets = (http: HttpClient): Api['tickets'] => ({
  list: (params) => http.get<Ticket[]>('/tickets', { ...params }),
  get: (id) => http.get<Ticket>(`/tickets/${seg(id)}`),
  ticketTypes: (params) => http.get<TicketType[]>('/ticket-types', { ...params }),
  discountCodes: (params) => http.get<DiscountCode[]>('/discount-codes', { ...params }),
})
