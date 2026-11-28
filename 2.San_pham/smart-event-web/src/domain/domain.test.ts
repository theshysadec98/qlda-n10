import { describe, expect, it } from 'vitest'
import {
  ROLES,
  dbSchema,
  emptyDb,
  feedbackSchema,
  ticketSchema,
  userSchema,
} from '@/domain'

const validFeedback = {
  id: 'f1',
  eventId: 'e1',
  attendeeId: 'a1',
  nps: 9,
  rating: 5,
  comment: 'Tuyệt vời',
  sessionRatings: [{ sessionId: 's1', rating: 4 }],
  createdAt: '2026-11-23T10:00:00+07:00',
}

const validTicket = {
  id: 't1',
  code: 'SE-ABC-123',
  eventId: 'e1',
  ticketTypeId: 'tt1',
  attendeeId: 'a1',
  orderId: 'o1',
  status: 'valid',
}

describe('domain schemas', () => {
  it('rejects feedback nps out of range', () => {
    expect(feedbackSchema.safeParse({ ...validFeedback, nps: 11 }).success).toBe(false)
    expect(feedbackSchema.safeParse({ ...validFeedback, rating: 0 }).success).toBe(false)
    expect(feedbackSchema.safeParse(validFeedback).success).toBe(true)
  })

  it('keeps ticket code unchanged', () => {
    expect(ticketSchema.parse(validTicket).code).toBe('SE-ABC-123')
  })

  it('accepts an empty db and rejects wrong schemaVersion', () => {
    const db = emptyDb()
    expect(dbSchema.safeParse(db).success).toBe(true)
    expect(db.schemaVersion).toBe(1)
    expect(dbSchema.safeParse({ ...db, schemaVersion: 2 }).success).toBe(false)
  })

  it('exposes the six roles', () => {
    expect([...ROLES]).toEqual(['admin', 'organizer', 'staff', 'attendee', 'sponsor', 'vendor'])
    expect(userSchema.safeParse({ id: 'u', name: 'A', email: 'a@b.vn', role: 'god' }).success).toBe(false)
  })
})
