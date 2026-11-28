import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus } from 'lucide-react'
import { DataTable } from '@/components/DataTable'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { BudgetItem } from '@/domain'
import { formatVnd } from '@/lib/domain/format'
import { cn } from '@/lib/utils'
import { CATEGORY_LABEL, isOver, itemUsedPct, itemVariance, signedVnd } from '../lib'

interface BudgetTableProps {
  items: BudgetItem[]
  canManage: boolean
  onAdd: () => void
  onEdit: (item: BudgetItem) => void
}

function columns(canManage: boolean, onEdit: (item: BudgetItem) => void): ColumnDef<BudgetItem, unknown>[] {
  const cols: ColumnDef<BudgetItem, unknown>[] = [
    { id: 'category', header: 'Danh mục', accessorFn: (i) => CATEGORY_LABEL[i.category] },
    { accessorKey: 'name', header: 'Hạng mục' },
    { accessorKey: 'planned', header: 'Dự toán', cell: ({ row }) => formatVnd(row.original.planned) },
    { accessorKey: 'actual', header: 'Thực chi', cell: ({ row }) => formatVnd(row.original.actual) },
    {
      id: 'variance',
      header: 'Chênh lệch',
      accessorFn: itemVariance,
      cell: ({ row }) => {
        const v = itemVariance(row.original)
        return <span className={cn('font-medium', v > 0 && 'text-red-600', v < 0 && 'text-emerald-700')}>{signedVnd(v)}</span>
      },
    },
    {
      id: 'used',
      header: '% đã chi',
      accessorFn: itemUsedPct,
      cell: ({ row }) => {
        const pct = itemUsedPct(row.original)
        return (
          <div className="flex min-w-24 items-center gap-2">
            <Progress
              value={Math.min(pct, 100)}
              aria-label={`Đã chi ${Math.round(pct)}% dự toán: ${row.original.name}`}
              className={cn('h-1.5 flex-1', isOver(row.original) && 'bg-red-100 [&>div]:bg-red-600')}
            />
            <span className="w-10 text-right text-xs tabular-nums">{Math.round(pct)}%</span>
          </div>
        )
      },
    },
  ]
  if (canManage) {
    cols.push({
      id: 'actions',
      header: '',
      enableSorting: false,
      cell: ({ row }) => (
        <Button variant="ghost" size="icon" aria-label={`Sửa hạng mục: ${row.original.name}`} onClick={() => onEdit(row.original)}>
          <Pencil aria-hidden />
        </Button>
      ),
    })
  }
  return cols
}

/** Budget items with planned/actual/variance; rows over budget carry `data-over="true"` and a red style. */
export function BudgetTable({ items, canManage, onAdd, onEdit }: BudgetTableProps) {
  return (
    <DataTable
      columns={columns(canManage, onEdit)}
      data={items}
      searchPlaceholder="Tìm hạng mục…"
      emptyTitle="Chưa có hạng mục ngân sách"
      emptyDescription="Thêm hạng mục đầu tiên để theo dõi dự toán và thực chi."
      rowProps={(item) => (isOver(item) ? { 'data-over': 'true', className: 'bg-red-50/70 text-red-700 hover:bg-red-50' } : { 'data-over': 'false' })}
      toolbar={
        canManage && (
          <Button onClick={onAdd}>
            <Plus aria-hidden /> Thêm hạng mục
          </Button>
        )
      }
    />
  )
}
