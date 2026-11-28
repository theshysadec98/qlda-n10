import { attendeeSchema, type Attendee } from '@/domain'
import type { Api } from '../../types'
import { withLatency } from '../delay'
import { mutate, newId } from '../store'
import { copy, findById, matches, read, readById } from '../util'

const rowSchema = attendeeSchema.pick({ fullName: true, email: true })

export const attendees: Api['attendees'] = {
  list: (params) => read((db) => db.attendees.filter((a) => matches(a, params))),
  get: (id) => readById((db) => db.attendees, 'người tham dự', id),
  toggleSchedule: (attendeeId, sessionId, actorId) =>
    withLatency(() =>
      copy(
        mutate({ actorId, action: 'Cập nhật lịch cá nhân', target: sessionId }, (db) => {
          const attendee = findById(db.attendees, 'người tham dự', attendeeId)
          findById(db.sessions, 'phiên', sessionId)
          attendee.scheduleSessionIds = attendee.scheduleSessionIds.includes(sessionId)
            ? attendee.scheduleSessionIds.filter((s) => s !== sessionId)
            : [...attendee.scheduleSessionIds, sessionId]
          return attendee
        }),
      ),
    ),
  importMany: (eventId, rows, actorId) =>
    withLatency(() =>
      copy(
        mutate({ actorId, action: 'Nhập người tham dự', target: eventId }, (db) => {
          findById(db.events, 'sự kiện', eventId)
          // Validate every row before adding anyone.
          rows.forEach((row, i) => {
            if (!rowSchema.safeParse(row).success) throw new Error(`Dòng ${i + 1}: họ tên hoặc email không hợp lệ`)
          })
          const now = new Date().toISOString()
          const created: Attendee[] = []
          for (const row of rows) {
            created.push({
              id: newId('att', [...db.attendees, ...created]),
              eventId,
              fullName: row.fullName,
              email: row.email,
              phone: row.phone ?? '',
              ...(row.company ? { company: row.company } : {}),
              segment: row.segment ?? 'standard',
              createdAt: now,
              interests: [],
              scheduleSessionIds: [],
            })
          }
          db.attendees.push(...created)
          return created
        }),
      ),
    ),
}
