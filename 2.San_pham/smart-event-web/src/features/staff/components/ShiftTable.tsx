import type { ColumnDef } from '@tanstack/react-table'
import { useMemo } from 'react'
import { DataTable } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import type { Shift, Staff, Zone } from '@/domain'
import { formatTime } from '@/lib/domain/format'
import { attendanceLabel, SHIFT_STATUS, shiftStatus } from '../lib'

interface ShiftTableProps {
  shifts: Shift[]
  staff: Staff[]
  zones: Zone[]
  now: Date
}

/** Shifts of the shown day with their zone, hours, attendance time and status. */
export function ShiftTable({ shifts, staff, zones, now }: ShiftTableProps) {
  const columns = useMemo<ColumnDef<Shift, unknown>[]>(
    () => [
      { id: 'staff', header: 'Nhân sự', accessorFn: (s) => staff.find((m) => m.id === s.staffId)?.fullName ?? 'Nhân sự đã xóa' },
      { id: 'zone', header: 'Khu vực', accessorFn: (s) => zones.find((z) => z.id === s.zoneId)?.name ?? 'Khu vực đã xóa' },
      { accessorKey: 'startAt', header: 'Bắt đầu', cell: ({ row }) => formatTime(row.original.startAt) },
      { accessorKey: 'endAt', header: 'Kết thúc', cell: ({ row }) => formatTime(row.original.endAt) },
      {
        id: 'attendance',
        header: 'Chấm công',
        accessorFn: (s) => attendanceLabel(s, now),
        cell: ({ row }) => {
          const label = attendanceLabel(row.original, now)
          return <span className={label === 'Vắng' ? 'font-medium text-red-700' : undefined}>{label}</span>
        },
      },
      {
        id: 'status',
        header: 'Trạng thái',
        accessorFn: (s) => SHIFT_STATUS[shiftStatus(s, now)].label,
        cell: ({ row }) => <StatusBadge status={shiftStatus(row.original, now)} map={SHIFT_STATUS} />,
      },
    ],
    [staff, zones, now],
  )
  return <DataTable columns={columns} data={shifts} searchPlaceholder="Tìm ca…" emptyTitle="Chưa có ca nào trong ngày" />
}
