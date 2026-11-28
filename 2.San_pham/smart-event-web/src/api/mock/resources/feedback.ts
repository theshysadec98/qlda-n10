import type { Api } from '../../types'
import { withLatency } from '../delay'
import { mutate, newId } from '../store'
import { copy, findById, matches, read, readById } from '../util'

export const feedback: Api['feedback'] = {
  list: (params) => read((db) => db.feedback.filter((f) => matches(f, params))),
  get: (id) => readById((db) => db.feedback, 'phản hồi', id),
  submit: (input, actorId) =>
    withLatency(() =>
      copy(
        mutate({ actorId, action: 'Gửi phản hồi', target: input.eventId }, (db) => {
          findById(db.events, 'sự kiện', input.eventId)
          findById(db.attendees, 'người tham dự', input.attendeeId)
          const row = { ...input, id: newId('fb', db.feedback), createdAt: new Date().toISOString() }
          db.feedback.push(row)
          return row
        }),
      ),
    ),
}
