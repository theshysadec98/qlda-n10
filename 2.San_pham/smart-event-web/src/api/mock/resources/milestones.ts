import type { Api } from '../../types'
import { matches, read, readById } from '../util'

export const milestones: Api['milestones'] = {
  list: (params) => read((db) => db.milestones.filter((m) => matches(m, params))),
  get: (id) => readById((db) => db.milestones, 'mốc tiến độ', id),
}
