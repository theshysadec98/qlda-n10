import { describe, expect, it } from 'vitest'
import type { Session } from '@/domain'
import { findSessionConflicts } from './program'

const session = (o: Partial<Session> & Pick<Session, 'id' | 'startAt' | 'endAt'>): Session => ({
  eventId: 'e1',
  roomId: 'r1',
  title: 't',
  track: '',
  speakerIds: [],
  ...o,
})
const at = (hhmm: string) => `2026-12-01T${hhmm}:00+07:00`

describe('findSessionConflicts', () => {
  it('flags overlapping sessions in the same room', () => {
    const a = session({ id: 'a', startAt: at('09:00'), endAt: at('10:00') })
    const b = session({ id: 'b', startAt: at('09:30'), endAt: at('10:30') })
    expect(findSessionConflicts([a, b])).toEqual([{ a, b, kind: 'room' }])
  })

  it('treats back-to-back sessions as non-conflicting', () => {
    const a = session({ id: 'a', startAt: at('09:00'), endAt: at('10:00') })
    const b = session({ id: 'b', startAt: at('10:00'), endAt: at('11:00') })
    expect(findSessionConflicts([a, b])).toEqual([])
  })

  it('flags a speaker in two rooms at once', () => {
    const a = session({ id: 'a', roomId: 'r1', speakerIds: ['s1'], startAt: at('09:00'), endAt: at('10:00') })
    const b = session({ id: 'b', roomId: 'r2', speakerIds: ['s1'], startAt: at('09:30'), endAt: at('10:30') })
    expect(findSessionConflicts([a, b])).toEqual([{ a, b, kind: 'speaker' }])
  })

  it('ignores overlaps with different rooms and speakers', () => {
    const a = session({ id: 'a', roomId: 'r1', speakerIds: ['s1'], startAt: at('09:00'), endAt: at('10:00') })
    const b = session({ id: 'b', roomId: 'r2', speakerIds: ['s2'], startAt: at('09:30'), endAt: at('10:30') })
    expect(findSessionConflicts([a, b])).toEqual([])
  })
})
