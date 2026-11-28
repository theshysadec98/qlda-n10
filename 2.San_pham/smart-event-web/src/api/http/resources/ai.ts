import type { FeedbackSummary, ForecastPoint, SessionRecommendation, StaffingSuggestion } from '@/simulators/ai'
import type { Api } from '../../types'
import type { HttpClient } from '../client'

/** `GET /ai/*`; `POST /ai/chat` → `{answer}`. */
export const ai = (http: HttpClient): Api['ai'] => ({
  forecastAttendance: (eventId) => http.get<ForecastPoint[]>('/ai/forecast', { eventId }),
  recommendSessions: (attendeeId, limit) =>
    http.get<SessionRecommendation[]>('/ai/recommendations', { attendeeId, limit }),
  suggestStaffing: (eventId) => http.get<StaffingSuggestion[]>('/ai/staffing', { eventId }),
  summarizeFeedback: (eventId) => http.get<FeedbackSummary>('/ai/feedback-summary', { eventId }),
  chat: async (eventId, question) => (await http.post<{ answer: string }>('/ai/chat', { eventId, question })).answer,
})
