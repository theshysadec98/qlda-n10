import { chat, forecastAttendance, recommendSessions, suggestStaffing, summarizeFeedback } from '@/simulators/ai'
import type { Api } from '../../types'
import { read } from '../util'

/** Rule-based "AI" features computed over the current db (see src/simulators/ai.ts). */
export const ai: Api['ai'] = {
  forecastAttendance: (eventId) => read((db) => forecastAttendance(db, eventId)),
  recommendSessions: (attendeeId, limit) => read((db) => recommendSessions(db, attendeeId, limit)),
  suggestStaffing: (eventId) => read((db) => suggestStaffing(db, eventId, db.readings)),
  summarizeFeedback: (eventId) => read((db) => summarizeFeedback(db, eventId)),
  chat: (eventId, question) => read((db) => chat(db, eventId, question)),
}
