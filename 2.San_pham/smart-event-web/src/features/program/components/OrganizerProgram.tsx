import { CalendarX, Plus } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Session } from '@/domain'
import { formatDate } from '@/lib/domain/format'
import { findSessionConflicts } from '@/lib/domain/program'
import { useSession } from '@/stores/session'
import { useProgramData } from '../hooks'
import { dayKey, describeConflicts, sessionDays, sessionsOnDay } from '../lib'
import { AgendaGrid } from './AgendaGrid'
import { ConflictNotice } from './ConflictNotice'
import { SessionDialog } from './SessionDialog'

type DialogState = { session?: Session } | null

/** Organizer view: conflict banner, day tabs, agenda grid and the add/edit dialog. */
export function OrganizerProgram() {
  const eventId = useSession((s) => s.eventId)
  const state = useProgramData(eventId)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [dialog, setDialog] = useState<DialogState>(null)

  return (
    <QueryGate state={state}>
      {({ sessions, rooms, speakers }) => {
        const days = sessionDays(sessions)
        const day = selectedDay !== null && days.includes(selectedDay) ? selectedDay : (days[0] ?? dayKey(new Date().toISOString()))
        const conflicts = findSessionConflicts(sessions)
        const conflictIds = new Set(conflicts.flatMap((c) => [c.a.id, c.b.id]))
        const firstRoom = rooms[0]
        return (
          <>
            <PageHeader
              title="Chương trình"
              description="Lưới agenda theo phòng và giờ; bấm vào một phiên để chỉnh sửa."
              actions={
                <Button onClick={() => setDialog({})} disabled={!firstRoom}>
                  <Plus aria-hidden /> Thêm phiên
                </Button>
              }
            />
            <div className="space-y-4">
              <ConflictNotice title={`Có ${conflicts.length} xung đột trong chương trình`} lines={describeConflicts(conflicts, rooms, speakers)} />
              {days.length > 1 && (
                <Tabs value={day} onValueChange={setSelectedDay}>
                  <TabsList className="h-auto flex-wrap">
                    {days.map((d) => (
                      <TabsTrigger key={d} value={d}>{formatDate(`${d}T12:00:00`)}</TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              )}
              {sessions.length === 0 ? (
                <EmptyState
                  icon={CalendarX}
                  title="Chưa có phiên nào"
                  description={firstRoom ? 'Thêm phiên đầu tiên để dựng chương trình sự kiện.' : 'Sự kiện chưa có phòng nên chưa thể xếp phiên.'}
                />
              ) : (
                <AgendaGrid
                  sessions={sessionsOnDay(sessions, day)}
                  rooms={rooms}
                  speakers={speakers}
                  conflictIds={conflictIds}
                  onSelect={(session) => setDialog({ session })}
                />
              )}
            </div>
            {dialog && firstRoom && (
              <SessionDialog
                session={dialog.session}
                eventId={eventId}
                rooms={rooms}
                speakers={speakers}
                sessions={sessions}
                defaultRoomId={firstRoom.id}
                defaultDay={day}
                onClose={() => setDialog(null)}
                onSaved={(saved) => setSelectedDay(dayKey(saved.startAt))}
              />
            )}
          </>
        )
      }}
    </QueryGate>
  )
}
