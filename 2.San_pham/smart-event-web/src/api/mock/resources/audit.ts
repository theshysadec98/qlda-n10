import type { Api } from '../../types'
import { matches, read, readById } from '../util'

export const audit: Api['audit'] = {
  list: ({ userId, limit }) =>
    read((db) => {
      const rows = db.auditLogs.filter((l) => matches(l, { userId })).sort((a, b) => b.at.localeCompare(a.at))
      return limit === undefined ? rows : rows.slice(0, limit)
    }),
  get: (id) => readById((db) => db.auditLogs, 'nhật ký', id),
}
