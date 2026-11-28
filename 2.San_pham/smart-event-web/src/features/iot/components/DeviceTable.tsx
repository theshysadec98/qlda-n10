import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { DEVICE_KIND_LABEL, DEVICE_STATUS, formatRelativeTime, type DeviceRow } from '../lib'

function columns(now: Date): ColumnDef<DeviceRow, unknown>[] {
  return [
    {
      id: 'id',
      header: 'Thiết bị',
      accessorFn: (r) => r.device.id,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.device.id}</span>,
    },
    { id: 'kind', header: 'Loại', accessorFn: (r) => DEVICE_KIND_LABEL[r.device.kind] },
    { accessorKey: 'zoneName', header: 'Khu vực' },
    {
      id: 'status',
      header: 'Trạng thái',
      accessorFn: (r) => DEVICE_STATUS[r.device.status].label,
      cell: ({ row }) => <StatusBadge status={row.original.device.status} map={DEVICE_STATUS} />,
    },
    {
      id: 'lastSeen',
      header: 'Lần cuối',
      accessorFn: (r) => r.device.lastSeen,
      cell: ({ row }) => formatRelativeTime(row.original.device.lastSeen, now),
      enableGlobalFilter: false,
    },
  ]
}

/** Devices of the event with kind, zone, status and last contact. */
export function DeviceTable({ rows, now }: { rows: DeviceRow[]; now: Date }) {
  return (
    <DataTable
      columns={columns(now)}
      data={rows}
      searchPlaceholder="Tìm thiết bị…"
      emptyTitle="Chưa có thiết bị"
      emptyDescription="Sự kiện này chưa gắn thiết bị IoT nào."
    />
  )
}
