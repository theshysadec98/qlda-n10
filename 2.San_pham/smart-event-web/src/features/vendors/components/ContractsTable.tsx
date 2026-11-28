import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { Progress } from '@/components/ui/progress'
import type { Vendor, VendorContract } from '@/domain'
import { formatVnd } from '@/lib/domain/format'
import { CONTRACT_STATUS, paidPercent } from '../lib'

/** Contracts of the event with value, paid amount + progress and status. */
export function ContractsTable({ contracts, vendors }: { contracts: VendorContract[]; vendors: Vendor[] }) {
  const names = new Map(vendors.map((v) => [v.id, v.name]))
  const columns: ColumnDef<VendorContract, unknown>[] = [
    { accessorKey: 'title', header: 'Hợp đồng', cell: ({ row }) => <span className="font-medium">{row.original.title}</span> },
    { id: 'vendor', header: 'Nhà cung cấp', accessorFn: (c) => names.get(c.vendorId) ?? '—' },
    { accessorKey: 'value', header: 'Giá trị', cell: ({ row }) => formatVnd(row.original.value) },
    {
      accessorKey: 'paid',
      header: 'Đã thanh toán',
      cell: ({ row }) => (
        <div className="flex min-w-36 flex-col gap-1">
          <span>{formatVnd(row.original.paid)}</span>
          <Progress value={paidPercent(row.original)} aria-label={`Đã thanh toán ${paidPercent(row.original)}%`} className="h-1.5" />
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Trạng thái',
      accessorFn: (c) => CONTRACT_STATUS[c.status].label,
      cell: ({ row }) => <StatusBadge status={row.original.status} map={CONTRACT_STATUS} />,
    },
  ]
  return (
    <DataTable
      columns={columns}
      data={contracts}
      searchPlaceholder="Tìm hợp đồng…"
      emptyTitle="Chưa có hợp đồng"
      emptyDescription="Sự kiện này chưa có hợp đồng nhà cung cấp."
    />
  )
}
