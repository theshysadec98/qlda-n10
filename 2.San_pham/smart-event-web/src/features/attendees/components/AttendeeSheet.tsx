import type { ReactNode } from 'react'
import { StatusBadge } from '@/components/StatusBadge'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import type { CheckIn, Order, Ticket, TicketType } from '@/domain'
import { formatDate, formatDateTime, formatVnd } from '@/lib/domain/format'
import { ORDER_STATUS, TICKET_STATUS } from '@/features/tickets/statusMaps'
import { attendeeDetail, type AttendeeRow } from '../lib'
import { CHECKIN_METHOD_LABEL, SEGMENT } from '../statusMaps'

export interface AttendeeSheetData {
  tickets: Ticket[]
  ticketTypes: TicketType[]
  orders: Order[]
  checkins: CheckIn[]
}

function Section({ title, empty, isEmpty, children }: { title: string; empty: string; isEmpty: boolean; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {isEmpty ? <p className="text-sm text-muted-foreground">{empty}</p> : children}
    </section>
  )
}

interface AttendeeSheetProps {
  row: AttendeeRow | null
  data: AttendeeSheetData
  onClose: () => void
}

/** Side sheet with one attendee's profile, tickets, orders, schedule size and check-ins. */
export function AttendeeSheet({ row, data, onClose }: AttendeeSheetProps) {
  const detail = row ? attendeeDetail(row.id, data) : null
  const typeName = (id: string): string => data.ticketTypes.find((t) => t.id === id)?.name ?? id
  const ticketCode = (id: string): string => data.tickets.find((t) => t.id === id)?.code ?? id

  return (
    <Sheet open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="overflow-y-auto sm:max-w-md">
        {row && detail && (
          <>
            <SheetHeader>
              <SheetTitle>{row.fullName}</SheetTitle>
              <SheetDescription>{row.email}</SheetDescription>
            </SheetHeader>
            <div className="space-y-5 px-4 pb-6">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Điện thoại</dt><dd>{row.phone || '—'}</dd>
                <dt className="text-muted-foreground">Công ty</dt><dd>{row.company ?? '—'}</dd>
                <dt className="text-muted-foreground">Phân khúc</dt><dd><StatusBadge status={row.segment} map={SEGMENT} /></dd>
                <dt className="text-muted-foreground">Ngày tạo</dt><dd>{formatDate(row.createdAt)}</dd>
                <dt className="text-muted-foreground">Lịch cá nhân</dt><dd>{row.scheduleSessionIds.length} phiên</dd>
              </dl>
              <Section title={`Vé (${detail.tickets.length})`} empty="Chưa có vé." isEmpty={detail.tickets.length === 0}>
                <ul className="space-y-1.5 text-sm">
                  {detail.tickets.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-2">
                      <span className="min-w-0"><span className="font-mono">{t.code}</span> · {typeName(t.ticketTypeId)}</span>
                      <StatusBadge status={t.status} map={TICKET_STATUS} />
                    </li>
                  ))}
                </ul>
              </Section>
              <Section title={`Đơn hàng (${detail.orders.length})`} empty="Chưa có đơn hàng." isEmpty={detail.orders.length === 0}>
                <ul className="space-y-1.5 text-sm">
                  {detail.orders.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-2">
                      <span className="min-w-0">{o.id} · {formatVnd(o.total)} · {formatDate(o.createdAt)}</span>
                      <StatusBadge status={o.status} map={ORDER_STATUS} />
                    </li>
                  ))}
                </ul>
              </Section>
              <Section title={`Check-in (${detail.checkIns.length})`} empty="Chưa check-in." isEmpty={detail.checkIns.length === 0}>
                <ul className="space-y-1.5 text-sm">
                  {detail.checkIns.map((c) => (
                    <li key={c.id}>
                      <span className="font-mono">{ticketCode(c.ticketId)}</span> · {c.gate} · {CHECKIN_METHOD_LABEL[c.method]} · {formatDateTime(c.at)}
                    </li>
                  ))}
                </ul>
              </Section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
