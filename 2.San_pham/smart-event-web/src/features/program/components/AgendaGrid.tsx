import type { Room, Session, Speaker } from '@/domain'
import { formatTime } from '@/lib/domain/format'
import { cn } from '@/lib/utils'
import { assignLanes, blockPlacement, columnKey, slotGrid, UNASSIGNED_ROOM } from '../lib'

const ROW_HEIGHT = '3.25rem'
const TIME_COLUMN = '4rem'
const ROOM_MIN_WIDTH = '11rem'

interface AgendaGridProps {
  /** Sessions of the shown day only. */
  sessions: Session[]
  rooms: Room[]
  speakers: Speaker[]
  /** Ids of sessions involved in a conflict (highlighted). */
  conflictIds: ReadonlySet<string>
  onSelect: (session: Session) => void
}

/** Agenda grid of one day: a column per room, a row per 30 minutes; sessions are blocks spanning their duration. */
export function AgendaGrid({ sessions, rooms, speakers, conflictIds, onSelect }: AgendaGridProps) {
  const grid = slotGrid(sessions)
  if (!grid) return null
  const roomIds = rooms.map((r) => r.id)
  const lanes = assignLanes(sessions, roomIds)
  const hasUnassigned = sessions.some((s) => columnKey(s, roomIds) === UNASSIGNED_ROOM)
  const columns = [
    ...rooms.map((r) => ({ id: r.id, name: r.name })),
    ...(hasUnassigned ? [{ id: UNASSIGNED_ROOM, name: 'Chưa xếp phòng' }] : []),
  ]
  const names = (s: Session): string =>
    s.speakerIds.map((id) => speakers.find((sp) => sp.id === id)?.name).filter((n): n is string => !!n).join(', ')
  return (
    <div role="region" aria-label="Lưới agenda" className="overflow-x-auto rounded-lg border bg-white">
      <div
        className="grid min-w-max"
        style={{
          gridTemplateColumns: `${TIME_COLUMN} repeat(${columns.length}, minmax(${ROOM_MIN_WIDTH}, 1fr))`,
          gridTemplateRows: `auto repeat(${grid.rows}, ${ROW_HEIGHT})`,
        }}
      >
        <div className="sticky left-0 z-20 border-b bg-slate-50" />
        {columns.map((room) => (
          <div key={room.id} className="border-b border-l bg-slate-50 px-3 py-2 text-sm font-medium">
            {room.name}
          </div>
        ))}
        {grid.labels.map((time, row) => (
          <div
            key={time}
            style={{ gridRow: row + 2, gridColumn: 1 }}
            className="sticky left-0 z-10 border-b bg-white px-2 pt-1 text-xs text-muted-foreground"
          >
            {time}
          </div>
        ))}
        {grid.labels.map((time, row) =>
          columns.map((room, col) => (
            <div key={`${time}-${room.id}`} aria-hidden style={{ gridRow: row + 2, gridColumn: col + 2 }} className="border-b border-l" />
          )),
        )}
        {sessions.map((session) => {
          const col = columns.findIndex((c) => c.id === columnKey(session, roomIds))
          const { lane, lanes: count } = lanes.get(session.id) ?? { lane: 0, lanes: 1 }
          const { row, span } = blockPlacement(session, grid)
          const conflicted = conflictIds.has(session.id)
          return (
            <button
              key={session.id}
              type="button"
              onClick={() => onSelect(session)}
              aria-label={`Sửa phiên: ${session.title}`}
              style={{
                gridRow: `${row + 2} / span ${span}`,
                gridColumn: col + 2,
                justifySelf: 'start',
                width: `calc(100% / ${count} - 4px)`,
                marginLeft: `calc(100% * ${lane} / ${count} + 2px)`,
              }}
              className={cn(
                'z-10 my-0.5 min-w-0 overflow-hidden rounded-md border p-2 text-left text-xs transition-colors',
                conflicted
                  ? 'border-amber-400 bg-amber-100 hover:bg-amber-200'
                  : 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100',
              )}
            >
              <span className="block truncate text-sm font-semibold text-slate-900">{session.title}</span>
              <span className="block text-muted-foreground">
                {formatTime(session.startAt)} - {formatTime(session.endAt)}
              </span>
              <span className="block truncate text-muted-foreground">{names(session)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
