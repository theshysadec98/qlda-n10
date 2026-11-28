import type { Api } from '../../types'
import { withLatency } from '../delay'
import { mutate, newId } from '../store'
import { copy, matches, read, readById } from '../util'

export const program: Api['program'] = {
  list: (params) => read((db) => db.sessions.filter((s) => matches(s, params))),
  get: (id) => readById((db) => db.sessions, 'phiên', id),
  rooms: (params) => read((db) => db.rooms.filter((r) => matches(r, params))),
  speakers: () => read((db) => db.speakers),
  upsertSession: (input, actorId) =>
    withLatency(() =>
      copy(
        mutate({ actorId, action: input.id ? 'Cập nhật phiên' : 'Thêm phiên', target: input.id ?? input.title }, (db) => {
          if (!input.id) {
            const session = { ...input, id: newId('ses', db.sessions) }
            db.sessions.push(session)
            return session
          }
          const index = db.sessions.findIndex((s) => s.id === input.id)
          if (index < 0) throw new Error('Không tìm thấy phiên')
          const session = { ...input, id: input.id }
          db.sessions[index] = session
          return session
        }),
      ),
    ),
}
