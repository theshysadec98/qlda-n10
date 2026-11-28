import type { ColumnDef } from '@tanstack/react-table'
import { useMemo } from 'react'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { Progress } from '@/components/ui/progress'
import type { Attendee, DiscountCode, Order, TicketType } from '@/domain'
import { formatDate, formatDateTime, formatVnd } from '@/lib/domain/format'
import { orderItemsSummary, remaining, soldPercent } from '../lib'
import { ORDER_STATUS } from '../statusMaps'

/** Ticket types: price, quota, sold with a progress bar, and the sales window. */
export function TicketTypesTable({ types }: { types: TicketType[] }) {
  const columns = useMemo<ColumnDef<TicketType, unknown>[]>(
    () => [
      { accessorKey: 'name', header: 'Loại vé', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
      { accessorKey: 'price', header: 'Giá', cell: ({ row }) => formatVnd(row.original.price) },
      { accessorKey: 'quota', header: 'Số lượng' },
      {
        id: 'sold',
        header: 'Đã bán',
        accessorFn: (t) => t.sold,
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className="min-w-36 space-y-1">
              <Progress value={soldPercent(t)} aria-label={`Đã bán ${t.name}`} aria-valuenow={Math.round(soldPercent(t))} />
              <p className="text-xs text-muted-foreground">{t.sold}/{t.quota} · còn {remaining(t)}</p>
            </div>
          )
        },
      },
      {
        id: 'window',
        header: 'Thời gian bán',
        accessorFn: (t) => t.salesStart,
        cell: ({ row }) => `${formatDate(row.original.salesStart)} – ${formatDate(row.original.salesEnd)}`,
      },
    ],
    [],
  )
  return <DataTable columns={columns} data={types} searchPlaceholder="Tìm loại vé…" emptyTitle="Chưa có loại vé" emptyDescription="Sự kiện này chưa mở bán loại vé nào." />
}

/** Discount codes with their usage. */
export function DiscountCodesTable({ codes }: { codes: DiscountCode[] }) {
  const columns = useMemo<ColumnDef<DiscountCode, unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Mã', cell: ({ row }) => <span className="font-mono font-medium">{row.original.code}</span> },
      { accessorKey: 'percent', header: 'Giảm', cell: ({ row }) => `${row.original.percent}%` },
      { id: 'usage', header: 'Đã dùng / giới hạn', accessorFn: (c) => c.used, cell: ({ row }) => `${row.original.used}/${row.original.usageLimit}` },
    ],
    [],
  )
  return <DataTable columns={columns} data={codes} searchPlaceholder="Tìm mã giảm giá…" emptyTitle="Chưa có mã giảm giá" emptyDescription="Sự kiện này chưa phát hành mã giảm giá." />
}

interface OrdersTableProps {
  orders: Order[]
  attendees: Attendee[]
  types: TicketType[]
}

/** Orders of the event with buyer name and ticket summary. */
export function OrdersTable({ orders, attendees, types }: OrdersTableProps) {
  const columns = useMemo<ColumnDef<Order, unknown>[]>(() => {
    const nameOf = (id: string): string => attendees.find((a) => a.id === id)?.fullName ?? id
    return [
      { accessorKey: 'id', header: 'Mã đơn', cell: ({ row }) => <span className="font-mono">{row.original.id}</span> },
      { id: 'attendee', header: 'Người mua', accessorFn: (o) => nameOf(o.attendeeId) },
      { id: 'items', header: 'Vé', accessorFn: (o) => orderItemsSummary(o, types), enableSorting: false },
      { accessorKey: 'total', header: 'Tổng tiền', cell: ({ row }) => formatVnd(row.original.total) },
      {
        id: 'status',
        header: 'Trạng thái',
        accessorFn: (o) => ORDER_STATUS[o.status].label,
        cell: ({ row }) => <StatusBadge status={row.original.status} map={ORDER_STATUS} />,
      },
      { accessorKey: 'createdAt', header: 'Ngày', cell: ({ row }) => formatDateTime(row.original.createdAt) },
    ]
  }, [attendees, types])
  return <DataTable columns={columns} data={orders} searchPlaceholder="Tìm đơn hàng…" emptyTitle="Chưa có đơn hàng" emptyDescription="Đơn hàng sẽ xuất hiện khi người tham dự mua vé." />
}
