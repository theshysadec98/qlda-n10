import type { Api } from '../../types'
import { matches, read, readById } from '../util'

export const tickets: Api['tickets'] = {
  list: (params) => read((db) => db.tickets.filter((t) => matches(t, params))),
  get: (id) => readById((db) => db.tickets, 'vé', id),
  ticketTypes: (params) => read((db) => db.ticketTypes.filter((t) => matches(t, params))),
  discountCodes: (params) => read((db) => db.discountCodes.filter((d) => matches(d, params))),
}
