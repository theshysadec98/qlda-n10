import type { Api } from '../../types'
import { withLatency } from '../delay'
import { mutate, newId } from '../store'
import { copy, matches, read, readById } from '../util'

function slugify(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'su-kien'
}

export const events: Api['events'] = {
  list: (params) => read((db) => db.events.filter((e) => matches(e, params))),
  get: (id) => readById((db) => db.events, 'sự kiện', id),
  create: (input, actorId) =>
    withLatency(() =>
      copy(
        mutate({ actorId, action: 'Tạo sự kiện', target: input.name }, (db) => {
          const event = { ...input, id: newId('e', db.events), slug: slugify(input.name), status: input.status ?? 'draft' }
          db.events.push(event)
          return event
        }),
      ),
    ),
}
