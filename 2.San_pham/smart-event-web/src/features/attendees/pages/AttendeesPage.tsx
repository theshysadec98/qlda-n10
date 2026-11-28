import { Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { Button } from '@/components/ui/button'
import { useSession } from '@/stores/session'
import { AttendeeList } from '../components/AttendeeList'
import { AttendeeSheet } from '../components/AttendeeSheet'
import { ImportDialog } from '../components/ImportDialog'
import { useAttendeesData } from '../hooks'
import { buildRows } from '../lib'

/** "Người tham dự" (organizer): table with filters, detail sheet, CSV export and import. */
export function AttendeesPage() {
  const eventId = useSession((s) => s.eventId)
  const state = useAttendeesData(eventId)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const rows = useMemo(
    () => (state.data ? buildRows(state.data.attendees, state.data.tickets) : []),
    [state.data],
  )

  return (
    <>
      <PageHeader
        title="Người tham dự"
        description="Danh sách đăng ký, trạng thái vé và nhập/xuất dữ liệu."
        actions={<Button onClick={() => setImporting(true)}><Upload /> Nhập CSV</Button>}
      />
      <QueryGate state={state}>
        {(data) => (
          <>
            <AttendeeList rows={rows} onSelect={(row) => setSelectedId(row.id)} />
            <AttendeeSheet row={rows.find((r) => r.id === selectedId) ?? null} data={data} onClose={() => setSelectedId(null)} />
          </>
        )}
      </QueryGate>
      <ImportDialog open={importing} eventId={eventId} onOpenChange={setImporting} />
    </>
  )
}
