import { Ticket as TicketIcon } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { EmptyState } from '@/components/EmptyState'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { Ticket, TicketType } from '@/domain'
import { cn } from '@/lib/utils'
import { TICKET_STATUS } from '../statusMaps'

function TicketCard({ ticket, typeName }: { ticket: Ticket; typeName: string }) {
  return (
    <Card className="min-w-0" data-testid="ticket-card">
      <CardContent className="flex flex-col items-center gap-3 text-center">
        <div className={cn('rounded-lg border bg-white p-3', ticket.status !== 'valid' && 'opacity-40')}>
          <QRCodeSVG value={ticket.code} size={208} marginSize={0} className="h-auto w-full max-w-52" role="img" aria-label={`Mã QR của vé ${ticket.code}`} />
        </div>
        <p className="max-w-full font-mono text-xl font-semibold tracking-wide break-all">{ticket.code}</p>
        <p className="text-sm text-muted-foreground">{typeName}</p>
        <StatusBadge status={ticket.status} map={TICKET_STATUS} />
      </CardContent>
    </Card>
  )
}

interface MyTicketsProps {
  tickets: Ticket[]
  types: TicketType[]
  onBrowse: () => void
}

/** "Vé của tôi": one card per ticket with a large QR (value = ticket code) for the staff scanner. */
export function MyTickets({ tickets, types, onBrowse }: MyTicketsProps) {
  if (tickets.length === 0) {
    return (
      <EmptyState
        icon={TicketIcon}
        title="Bạn chưa có vé nào"
        description="Mua vé để nhận mã QR dùng khi check-in."
        action={<Button onClick={onBrowse}>Mua vé</Button>}
      />
    )
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tickets.map((t) => (
        <TicketCard key={t.id} ticket={t} typeName={types.find((type) => type.id === t.ticketTypeId)?.name ?? 'Vé'} />
      ))}
    </div>
  )
}
