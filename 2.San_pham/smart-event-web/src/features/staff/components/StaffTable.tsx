import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import { STAFF_POSITIONS, type StaffPosition } from '@/domain'
import { filterByPosition, KIND_STATUS, POSITION_STATUS, type StaffRow } from '../lib'

const SELECT_CLASS =
  'h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

const COLUMNS: ColumnDef<StaffRow, unknown>[] = [
  { id: 'name', header: 'Họ tên', accessorFn: (r) => r.staff.fullName, cell: ({ row }) => <span className="font-medium">{row.original.staff.fullName}</span> },
  { id: 'phone', header: 'Điện thoại', accessorFn: (r) => r.staff.phone },
  {
    id: 'position',
    header: 'Vị trí',
    accessorFn: (r) => POSITION_STATUS[r.staff.position].label,
    cell: ({ row }) => <StatusBadge status={row.original.staff.position} map={POSITION_STATUS} />,
  },
  {
    id: 'kind',
    header: 'Hình thức',
    accessorFn: (r) => KIND_STATUS[r.staff.isVolunteer ? 'volunteer' : 'employee'].label,
    cell: ({ row }) => <StatusBadge status={row.original.staff.isVolunteer ? 'volunteer' : 'employee'} map={KIND_STATUS} />,
  },
  { accessorKey: 'shiftCount', header: 'Số ca' },
  {
    id: 'rate',
    header: 'Tỉ lệ chấm công',
    accessorFn: (r) => r.rate ?? -1,
    cell: ({ row }) => (row.original.rate === null ? '—' : `${Math.round(row.original.rate * 100)}%`),
  },
]

/** Staff table with a position filter. */
export function StaffTable({ rows }: { rows: StaffRow[] }) {
  const [position, setPosition] = useState<StaffPosition | null>(null)
  const visible = useMemo(() => filterByPosition(rows, position), [rows, position])
  return (
    <DataTable
      columns={COLUMNS}
      data={visible}
      searchPlaceholder="Tìm nhân sự…"
      emptyTitle="Chưa có nhân sự"
      emptyDescription={position === null ? 'Sự kiện này chưa có nhân sự hoặc tình nguyện viên.' : 'Không có nhân sự ở vị trí này.'}
      toolbar={
        <select
          aria-label="Lọc theo vị trí"
          className={SELECT_CLASS}
          value={position ?? ''}
          onChange={(e) => setPosition(STAFF_POSITIONS.find((p) => p === e.target.value) ?? null)}
        >
          <option value="">Mọi vị trí</option>
          {STAFF_POSITIONS.map((p) => <option key={p} value={p}>{POSITION_STATUS[p].label}</option>)}
        </select>
      }
    />
  )
}
