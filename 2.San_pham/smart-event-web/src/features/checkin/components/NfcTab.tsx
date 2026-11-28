import { Nfc } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/EmptyState'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { Button } from '@/components/ui/button'
import type { Attendee, Ticket } from '@/domain'
import { cn } from '@/lib/utils'
import { simulateNfcTap } from '@/simulators/nfc'

const PULSE_MS = 700

interface NfcTabProps {
  samples: Ticket[]
  attendees: Map<string, Attendee>
  onTap: (code: string) => void
  pending: boolean
}

/** Simulated NFC reader: pick a sample card and "tap" it. */
export function NfcTab({ samples, attendees, onTap, pending }: NfcTabProps) {
  const [selectedId, setSelectedId] = useState('')
  const [tapping, setTapping] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const ticket = samples.find((t) => t.id === selectedId) ?? samples[0]
  if (!ticket) return <EmptyState icon={Nfc} title="Chưa có thẻ NFC mẫu" description="Sự kiện này chưa có vé nào gắn thẻ NFC." />

  const tap = () => {
    try {
      const code = simulateNfcTap(ticket)
      setTapping(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setTapping(false), PULSE_MS)
      onTap(code)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không đọc được thẻ NFC')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="nfc-sample" className="text-sm font-medium text-slate-700">
          Thẻ NFC mẫu
        </label>
        <SimulatedBadge />
      </div>
      <select
        id="nfc-sample"
        value={ticket.id}
        onChange={(e) => setSelectedId(e.target.value)}
        className="h-12 w-full rounded-md border border-input bg-white px-3 text-base"
      >
        {samples.map((t) => (
          <option key={t.id} value={t.id}>
            {attendees.get(t.attendeeId)?.fullName ?? t.code} — {t.nfcUid}
          </option>
        ))}
      </select>
      <div className="flex justify-center py-2">
        <div className="relative flex size-32 items-center justify-center">
          <span aria-hidden className={cn('absolute inset-0 rounded-full bg-indigo-400/40', tapping && 'animate-ping')} />
          <span className="relative flex size-24 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg">
            <Nfc className="size-10" aria-hidden />
          </span>
        </div>
      </div>
      <Button type="button" size="lg" onClick={tap} disabled={pending} className="h-12 w-full text-base">
        Chạm thẻ
      </Button>
    </div>
  )
}
