import type { Api } from '../../types'
import { matches, read, readById } from '../util'

export const users: Api['users'] = {
  list: (params) => read((db) => db.users.filter((u) => matches(u, params))),
  get: (id) => readById((db) => db.users, 'người dùng', id),
}
