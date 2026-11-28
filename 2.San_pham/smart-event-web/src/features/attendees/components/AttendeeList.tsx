import type { ColumnDef } from '@tanstack/react-table'
import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { SEGMENTS } from '@/domain'
import { formatDate } from '@/lib/domain/format'
import { downloadTextFile } from '@/lib/download'
import {
  attendeesToCsv, filterRows, type AttendeeRow, type AttendeeTicketStatus, type SegmentFilter, type TicketFilter,
} from '../lib'
import { ATTENDEE_TICKET_STATUS, SEGMENT } from '../statusMaps'

const SELECT_CLASS =
  'h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'
const TICKET_STATUSES = Object.keys(ATTENDEE_TICKET_STATUS) as AttendeeTicketStatus[]

interface AttendeeListProps {
  rows: AttendeeRow[]
  onSelect: (row: AttendeeRow) => void
}

/** Attendee table with segment / ticket-status filters and CSV export of what is currently shown. */
export function AttendeeList({ rows, onSelect }: AttendeeListProps) {
  const [segment, setSegment] = useState<SegmentFilter>('all')
  const [ticket, setTicket] = useState<TicketFilter>('all')
  const visible = useMemo(() => filterRows(rows, { segment, ticket }), [rows, segment, ticket])

  const columns = useMemo<ColumnDef<AttendeeRow, unknown>[]>(
    () => [
      {
        accessorKey: 'fullName',
        header: 'Họ tên',
        cell: ({ row }) => (
          <button type="button" onClick={() => onSelect(row.original)} className="text-left font-medium text-indigo-700 hover:underline">
            {row.original.fullName}
          </button>
        ),
      },
      { accessorKey: 'email', header: 'Email' },
      { accessorKey: 'phone', header: 'Điện thoại' },
      { id: 'company', header: 'Công ty', accessorFn: (r) => r.company ?? '' },
      {
        id: 'segment',
        header: 'Phân khúc',
        accessorFn: (r) => SEGMENT[r.segment].label,
        cell: ({ row }) => <StatusBadge status={row.original.segment} map={SEGMENT} />,
      },
      {
        id: 'ticketStatus',
        header: 'Trạng thái vé',
        accessorFn: (r) => ATTENDEE_TICKET_STATUS[r.ticketStatus].label,
        cell: ({ row }) => <StatusBadge status={row.original.ticketStatus} map={ATTENDEE_TICKET_STATUS} />,
      },
      {
        accessorKey: 'createdAt',
        header: 'Ngày tạo',
        cell: ({ row }) => formatDate(row.original.createdAt),
      },
    ],
    [onSelect],
  )

  const toolbar = (
    <>
      <select aria-label="Lọc theo phân khúc" className={SELECT_CLASS} value={segment} onChange={(e) => setSegment(e.target.value as SegmentFilter)}>
        <option value="all">Mọi phân khúc</option>
        {SEGMENTS.map((s) => <option key={s} value={s}>{SEGMENT[s].label}</option>)}
      </select>
      <select aria-label="Lọc theo trạng thái vé" className={SELECT_CLASS} value={ticket} onChange={(e) => setTicket(e.target.value as TicketFilter)}>
        <option value="all">Mọi trạng thái vé</option>
        {TICKET_STATUSES.map((s) => <option key={s} value={s}>{ATTENDEE_TICKET_STATUS[s].label}</option>)}
      </select>
      <Button variant="outline" onClick={() => downloadTextFile('nguoi-tham-du.csv', attendeesToCsv(visible))}>
        <Download /> Xuất CSV
      </Button>
    </>
  )

  return (
    <DataTable
      columns={columns}
      data={visible}
      searchPlaceholder="Tìm theo tên, email, công ty…"
      toolbar={toolbar}
      onRowClick={onSelect}
      emptyTitle={rows.length === 0 ? "Chưa có người tham dự" : "Không có người khớp bộ lọc"}
      emptyDescription={rows.length === 0 ? "Nhập danh sách từ tệp CSV hoặc chờ người tham dự đăng ký." : "Đổi bộ lọc phân khúc hoặc trạng thái vé."}
    />
  )
}
