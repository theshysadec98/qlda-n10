import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/stores/session'
import { CheckInCounter } from '../components/CheckInCounter'
import { GateSelector } from '../components/GateSelector'
import { ManualTab } from '../components/ManualTab'
import { NfcTab } from '../components/NfcTab'
import { QrTab } from '../components/QrTab'
import { RecentList } from '../components/RecentList'
import { ResultPanel } from '../components/ResultPanel'
import { useCheckInData, useCheckInFlow } from '../hooks'
import { checkInStats, loadGate, nfcSampleTickets, recentCheckIns, saveGate, type Gate } from '../lib'

type Tab = 'qr' | 'manual' | 'nfc'

/** "Check-in": gate, live counter, QR / manual / simulated NFC entry, big result panel and recent list. */
export function CheckInPage() {
  const eventId = useSession((s) => s.eventId)
  const state = useCheckInData(eventId)
  const [gate, setGate] = useState<Gate>(loadGate)
  const [tab, setTab] = useState<Tab>('qr')
  const { submit, outcome, pending } = useCheckInFlow(eventId, gate)

  const changeGate = (next: Gate) => {
    setGate(next)
    saveGate(next)
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader title="Check-in" description="Quét QR, nhập mã hoặc chạm thẻ NFC để check-in khách." />
      <QueryGate state={state}>
        {({ tickets, checkIns, attendees, types }) => {
          const attendeeById = new Map(attendees.map((a) => [a.id, a]))
          const typeById = new Map(types.map((t) => [t.id, t]))
          const ticket = outcome?.result.ticket
          return (
            <div className="space-y-4">
              <div className="space-y-4 rounded-xl border bg-white p-4">
                <GateSelector value={gate} onChange={changeGate} />
                <CheckInCounter stats={checkInStats(tickets)} />
              </div>
              {outcome && (
                <ResultPanel
                  key={outcome.seq}
                  outcome={outcome}
                  attendeeName={ticket && attendeeById.get(ticket.attendeeId)?.fullName}
                  typeName={ticket && typeById.get(ticket.ticketTypeId)?.name}
                  previous={ticket && checkIns.find((c) => c.ticketId === ticket.id)}
                />
              )}
              <Tabs value={tab} onValueChange={(v) => setTab(v === 'manual' || v === 'nfc' ? v : 'qr')}>
                <TabsList className="grid h-12 w-full grid-cols-3">
                  <TabsTrigger value="qr" className="h-full">Quét QR</TabsTrigger>
                  <TabsTrigger value="manual" className="h-full">Nhập mã</TabsTrigger>
                  <TabsTrigger value="nfc" className="h-full">Chạm NFC</TabsTrigger>
                </TabsList>
                <TabsContent value="qr">
                  <QrTab onScan={(code) => void submit(code, 'qr')} onSwitch={setTab} pending={pending} shownCode={outcome?.code} />
                </TabsContent>
                <TabsContent value="manual">
                  <ManualTab onSubmit={(code) => void submit(code, 'manual')} pending={pending} />
                </TabsContent>
                <TabsContent value="nfc">
                  <NfcTab samples={nfcSampleTickets(tickets)} attendees={attendeeById} onTap={(code) => void submit(code, 'nfc')} pending={pending} />
                </TabsContent>
              </Tabs>
              <section className="space-y-2">
                <h2 className="text-sm font-semibold text-slate-900">Check-in gần đây</h2>
                <RecentList rows={recentCheckIns(checkIns, tickets, 10)} attendees={attendeeById} />
              </section>
            </div>
          )
        }}
      </QueryGate>
    </div>
  )
}
