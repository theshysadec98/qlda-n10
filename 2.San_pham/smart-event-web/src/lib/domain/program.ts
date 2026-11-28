import type { Session } from '@/domain'
import { intervalsOverlap } from './interval'

export interface SessionConflict {
  a: Session
  b: Session
  kind: 'room' | 'speaker'
}

/**
 * Pairs of sessions overlapping in time (half-open [start, end)) that share a room or a speaker.
 * A pair sharing both yields one entry per kind.
 */
export function findSessionConflicts(sessions: Session[]): SessionConflict[] {
  const conflicts: SessionConflict[] = []
  sessions.forEach((a, i) => {
    for (const b of sessions.slice(i + 1)) {
      if (!intervalsOverlap(a, b)) continue
      if (a.roomId === b.roomId) conflicts.push({ a, b, kind: 'room' })
      if (a.speakerIds.some((s) => b.speakerIds.includes(s))) conflicts.push({ a, b, kind: 'speaker' })
    }
  })
  return conflicts
}
