import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/stores/session'
import { useStaffData } from '../hooks'
import { dayKey, shiftDays, shiftsOfStaff, staffRows } from '../lib'
import { ShiftDialog } from './ShiftDialog'
import { ShiftSchedule } from './ShiftSchedule'
import { StaffTable } from './StaffTable'

type Tab = 'list' | 'schedule'

/** Organizer view: staff table, shift timeline by zone and the shift assignment dialog. */
export function OrganizerStaff() {
  const eventId = useSession((s) => s.eventId)
  const state = useStaffData(eventId)
  const [tab, setTab] = useState<Tab>('list')
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [assigning, setAssigning] = useState(false)

  return (
    <QueryGate state={state}>
      {({ staff, shifts: allShifts, zones }) => {
        const now = new Date()
        const shifts = shiftsOfStaff(allShifts, staff)
        const days = shiftDays(shifts)
        const today = format(now, 'yyyy-MM-dd')
        const day = selectedDay !== null && days.includes(selectedDay) ? selectedDay : days.includes(today) ? today : (days[0] ?? today)
        return (
          <>
            <PageHeader
              title="Nhân sự"
              description="Quản lý nhân viên, tình nguyện viên và lịch ca theo khu vực."
              actions={
                <Button onClick={() => setAssigning(true)} disabled={staff.length === 0 || zones.length === 0}>
                  <Plus aria-hidden /> Phân công ca
                </Button>
              }
            />
            <Tabs value={tab} onValueChange={(v) => setTab(v === 'schedule' ? 'schedule' : 'list')} className="space-y-4">
              <TabsList>
                <TabsTrigger value="list">Danh sách</TabsTrigger>
                <TabsTrigger value="schedule">Lịch ca</TabsTrigger>
              </TabsList>
              <TabsContent value="list">
                <StaffTable rows={staffRows(staff, shifts, now)} />
              </TabsContent>
              <TabsContent value="schedule">
                <ShiftSchedule shifts={shifts} staff={staff} zones={zones} day={day} onDayChange={setSelectedDay} now={now} />
              </TabsContent>
            </Tabs>
            {assigning && (
              <ShiftDialog
                staff={staff}
                zones={zones}
                shifts={shifts}
                defaultDay={day}
                onClose={() => setAssigning(false)}
                onAssigned={(shift) => {
                  setSelectedDay(dayKey(shift.startAt))
                  setTab('schedule')
                }}
              />
            )}
          </>
        )
      }}
    </QueryGate>
  )
}
