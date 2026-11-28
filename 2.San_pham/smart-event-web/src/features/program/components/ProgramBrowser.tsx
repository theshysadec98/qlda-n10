import { CalendarX } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Room, Session, Speaker } from '@/domain'
import { cn } from '@/lib/utils'
import { filterByTrack, tracksOf } from '../lib'
import { RecommendationCard } from './RecommendationCard'
import { SessionList, type ScheduleControls } from './SessionList'

interface ProgramBrowserProps {
  sessions: Session[]
  rooms: Room[]
  speakers: Speaker[]
  /** Present for attendees: enables "Thêm vào lịch", "Lịch của tôi" and the AI card. */
  schedule?: ScheduleControls & { attendeeId: string }
}

function TrackChips({ tracks, value, onChange }: { tracks: string[]; value: string | null; onChange: (track: string | null) => void }) {
  const chip = (label: string, track: string | null) => (
    <button
      key={label}
      type="button"
      aria-pressed={value === track}
      onClick={() => onChange(track)}
      className={cn(
        'rounded-full border px-3 py-1 text-sm transition-colors',
        value === track ? 'border-indigo-600 bg-indigo-600 text-white' : 'bg-white hover:bg-slate-50',
      )}
    >
      {label}
    </button>
  )
  return (
    <div role="group" aria-label="Lọc theo track" className="flex flex-wrap gap-2">
      {chip('Tất cả', null)}
      {tracks.map((t) => chip(t, t))}
    </div>
  )
}

/** Program list with track chips; attendees also get the "Lịch của tôi" tab and AI recommendations. */
export function ProgramBrowser({ sessions, rooms, speakers, schedule }: ProgramBrowserProps) {
  const [track, setTrack] = useState<string | null>(null)
  const visible = filterByTrack(sessions, track)

  const program = (
    <div className="space-y-4">
      <TrackChips tracks={tracksOf(sessions)} value={track} onChange={setTrack} />
      {visible.length === 0 ? (
        <EmptyState icon={CalendarX} title="Chưa có phiên nào" description="Không có phiên nào khớp với bộ lọc hiện tại." />
      ) : (
        <SessionList sessions={visible} rooms={rooms} speakers={speakers} schedule={schedule} />
      )}
    </div>
  )
  if (!schedule) return program

  return (
    <Tabs defaultValue="all" className="gap-4">
      <TabsList>
        <TabsTrigger value="all">Chương trình</TabsTrigger>
        <TabsTrigger value="mine">Lịch của tôi ({schedule.mine.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="all" className="space-y-4">
        <RecommendationCard attendeeId={schedule.attendeeId} onAdd={schedule.onToggle} pending={schedule.pending} />
        {program}
      </TabsContent>
      <TabsContent value="mine">
        {schedule.mine.length === 0 ? (
          <EmptyState icon={CalendarX} title="Lịch của bạn đang trống" description='Bấm "Thêm vào lịch" ở một phiên để đưa nó vào đây.' />
        ) : (
          <SessionList sessions={schedule.mine} rooms={rooms} speakers={speakers} schedule={schedule} />
        )}
      </TabsContent>
    </Tabs>
  )
}
