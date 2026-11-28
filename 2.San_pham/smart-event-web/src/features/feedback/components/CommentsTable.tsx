import type { ColumnDef } from '@tanstack/react-table'
import { Star } from 'lucide-react'
import { DataTable } from '@/components/DataTable'
import type { Feedback } from '@/domain'
import { formatDate } from '@/lib/domain/format'

const columns: ColumnDef<Feedback, unknown>[] = [
  { accessorKey: 'createdAt', header: 'Ngày', cell: ({ row }) => formatDate(row.original.createdAt) },
  {
    accessorKey: 'rating',
    header: 'Đánh giá',
    cell: ({ row }) => (
      <span className="inline-flex items-center gap-1">
        <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden /> {row.original.rating}/5
      </span>
    ),
  },
  { accessorKey: 'nps', header: 'NPS' },
  {
    accessorKey: 'comment',
    header: 'Nhận xét',
    cell: ({ row }) => <span className="block min-w-64 whitespace-normal">{row.original.comment}</span>,
  },
]

/** Comments of the event, newest first; responses without a comment are left out. */
export function CommentsTable({ feedback }: { feedback: Feedback[] }) {
  const rows = feedback.filter((f) => f.comment.trim() !== '').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <DataTable
      columns={columns}
      data={rows}
      searchPlaceholder="Tìm nhận xét…"
      emptyTitle="Chưa có nhận xét"
      emptyDescription="Người tham dự chưa để lại nhận xét nào."
    />
  )
}
