import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '@/components/DataTable'
import { formatDateTime } from '@/lib/domain/format'
import type { AuditRow } from '../lib'

const COLUMNS: ColumnDef<AuditRow, unknown>[] = [
  {
    id: 'at',
    header: 'Thời gian',
    accessorFn: (r) => r.log.at,
    cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatDateTime(row.original.log.at)}</span>,
    enableGlobalFilter: false,
  },
  { accessorKey: 'userName', header: 'Người thực hiện' },
  { id: 'action', header: 'Hành động', accessorFn: (r) => r.log.action },
  {
    id: 'target',
    header: 'Đối tượng',
    accessorFn: (r) => r.log.target,
    cell: ({ row }) => <span className="font-mono text-xs break-all">{row.original.log.target}</span>,
  },
]

/** Audit log, newest first, searchable by user, action and target. */
export function AuditTable({ rows }: { rows: AuditRow[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      data={rows}
      searchPlaceholder="Tìm trong nhật ký…"
      emptyTitle="Chưa có nhật ký"
      emptyDescription="Các thao tác thay đổi dữ liệu sẽ được ghi lại tại đây."
    />
  )
}
