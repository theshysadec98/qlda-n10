import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '@/components/DataTable'
import { CATEGORY_LABEL, type VendorRow } from '../lib'
import { StarRating } from './StarRating'

const COLUMNS: ColumnDef<VendorRow, unknown>[] = [
  { id: 'name', header: 'Nhà cung cấp', accessorFn: (r) => r.vendor.name, cell: ({ row }) => <span className="font-medium">{row.original.vendor.name}</span> },
  { id: 'category', header: 'Hạng mục', accessorFn: (r) => CATEGORY_LABEL[r.vendor.category] },
  { id: 'contact', header: 'Người liên hệ', accessorFn: (r) => r.vendor.contactName },
  { id: 'phone', header: 'Điện thoại', accessorFn: (r) => r.vendor.phone },
  { id: 'rating', header: 'Đánh giá', accessorFn: (r) => r.vendor.rating, cell: ({ row }) => <StarRating rating={row.original.vendor.rating} /> },
  { accessorKey: 'contractCount', header: 'Số hợp đồng' },
]

/** Vendor directory with rating stars and the number of contracts in the current event. */
export function VendorDirectory({ rows }: { rows: VendorRow[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      data={rows}
      searchPlaceholder="Tìm nhà cung cấp…"
      emptyTitle="Chưa có nhà cung cấp"
      emptyDescription="Danh bạ nhà cung cấp đang trống."
    />
  )
}
