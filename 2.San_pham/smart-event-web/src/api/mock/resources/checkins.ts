import type { CheckIn } from '@/domain'
import { validateCheckIn } from '@/lib/domain/checkin'
import type { Api } from '../../types'
import { withLatency } from '../delay'
import { getDb, mutate } from '../store'
import { copy, findById, matches, read, readById } from '../util'

export const checkins: Api['checkins'] = {
  list: (params) => read((db) => db.checkIns.filter((c) => matches(c, params))),
  get: (id) => readById((db) => db.checkIns, 'lượt check-in', id),
  checkIn: (input, actorId) =>
    withLatency(() => {
      const result = validateCheckIn(input.code, input.eventId, getDb())
      if (!result.ok) return copy(result)
      const { checkIn, ticket } = mutate({ actorId, action: 'Check-in vé', target: result.ticket.code }, (db) => {
        const ticket = findById(db.tickets, 'vé', result.ticket.id)
        ticket.status = 'used'
        const row: CheckIn = {
          id: `ci-${ticket.id}`,
          ticketId: ticket.id,
          eventId: input.eventId,
          method: input.method,
          gate: input.gate,
          staffId: input.staffId,
          at: new Date().toISOString(),
        }
        db.checkIns.push(row)
        return { checkIn: row, ticket }
      })
      return copy({ ok: true as const, ticket, checkIn })
    }),
}
