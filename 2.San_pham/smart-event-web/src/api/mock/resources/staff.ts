import type { Api } from '../../types'
import { withLatency } from '../delay'
import { getDb, mutate, newId } from '../store'
import { copy, findById, matches, read, readById } from '../util'

export const staff: Api['staff'] = {
  list: (params) => read((db) => db.staff.filter((s) => matches(s, params))),
  get: (id) => readById((db) => db.staff, 'nhân sự', id),
  shifts: (params) => read((db) => db.shifts.filter((s) => matches(s, params))),
  assignShift: (input, actorId) =>
    withLatency(() => {
      const id = newId('sh', getDb().shifts)
      return copy(
        mutate({ actorId, action: 'Phân công ca', target: id }, (db) => {
          findById(db.staff, 'nhân sự', input.staffId)
          findById(db.zones, 'khu vực', input.zoneId)
          if (!(Date.parse(input.endAt) > Date.parse(input.startAt))) throw new Error('Giờ kết thúc phải sau giờ bắt đầu')
          const shift = { ...input, id }
          db.shifts.push(shift)
          return shift
        }),
      )
    }),
  reportIncident: (input, actorId) =>
    withLatency(() => {
      mutate({ actorId, action: 'incident.report', target: `${input.zoneId}: ${input.description}` }, (db) => {
        const zone = findById(db.zones, 'khu vực', input.zoneId)
        if (zone.eventId !== input.eventId) throw new Error('Không tìm thấy khu vực')
      })
      const logs = getDb().auditLogs
      return copy(logs[logs.length - 1]!)
    }),
}
