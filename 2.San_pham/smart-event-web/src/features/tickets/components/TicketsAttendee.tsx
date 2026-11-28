import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MissingProfile } from '@/components/MissingProfile'
import { useSession } from '@/stores/session'
import { useMyTicketData, useTabParam } from '../hooks'
import { MyTickets } from './MyTickets'
import { PurchasePanel } from './PurchasePanel'

const TABS = ['buy', 'mine'] as const

function AttendeeTickets({ eventId, attendeeId }: { eventId: string; attendeeId: string }) {
  const state = useMyTicketData(eventId, attendeeId)
  const [tab, setTab] = useTabParam(TABS, 'buy')
  return (
    <QueryGate state={state}>
      {({ types, codes, tickets }) => (
        <Tabs value={tab} onValueChange={(v) => setTab(TABS.find((t) => t === v) ?? 'buy')}>
          <TabsList>
            <TabsTrigger value="buy">Mua vé</TabsTrigger>
            <TabsTrigger value="mine">Vé của tôi ({tickets.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="buy">
            {types.length === 0 ? (
              <EmptyState title="Chưa mở bán vé" description="Sự kiện này chưa có loại vé nào." />
            ) : (
              <PurchasePanel eventId={eventId} attendeeId={attendeeId} types={types} codes={codes} onPurchased={() => setTab('mine')} />
            )}
          </TabsContent>
          <TabsContent value="mine"><MyTickets tickets={tickets} types={types} onBrowse={() => setTab('buy')} /></TabsContent>
        </Tabs>
      )}
    </QueryGate>
  )
}

/** Attendee view of "Vé": buy tickets (simulated payment) and show the QR codes of owned tickets. */
export function TicketsAttendee() {
  const eventId = useSession((s) => s.eventId)
  const attendeeId = useSession((s) => s.user?.attendeeId)
  return (
    <>
      <PageHeader title="Vé" description="Mua vé và xuất trình mã QR khi check-in." />
      {attendeeId ? <AttendeeTickets eventId={eventId} attendeeId={attendeeId} /> : <MissingProfile what="hồ sơ người tham dự" />}
    </>
  )
}
