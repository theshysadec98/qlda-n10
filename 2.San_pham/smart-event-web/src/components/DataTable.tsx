import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Header,
  type Row,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, Search, SearchX } from 'lucide-react'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { DataTablePagination } from '@/components/DataTablePagination'
import { EmptyState } from '@/components/EmptyState'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { foldText } from '@/lib/text'
import { cn } from '@/lib/utils'

/** Extra attributes of a body row (state classes, `data-*` flags). */
export type RowProps = ComponentProps<'tr'> & { [K in `data-${string}`]?: string }

interface DataTableProps<T> {
  /** Accessor columns are sortable; set `enableSorting: false` to opt out (e.g. action columns). */
  columns: ColumnDef<T, unknown>[]
  data: T[]
  searchPlaceholder?: string
  /** Extra controls (filters, "Thêm mới" button) shown next to the search box. */
  toolbar?: ReactNode
  /** Title of the empty state when `data` is empty. */
  emptyTitle?: string
  emptyDescription?: string
  /** Makes whole rows clickable (e.g. open a detail sheet); keep a real button in a cell for keyboard users. */
  onRowClick?: (row: T) => void
  /** Per-row attributes, e.g. a warning class and `data-over` for rows that need attention. */
  rowProps?: (row: T) => RowProps
}

/** Case- and diacritic-insensitive "contains" match across all searchable columns. */
function foldedIncludes<T>(row: Row<T>, columnId: string, query: string): boolean {
  const value = row.getValue(columnId)
  return value !== null && value !== undefined && foldText(String(value)).includes(foldText(query))
}

function SortIcon({ direction }: { direction: false | 'asc' | 'desc' }) {
  if (direction === 'asc') return <ArrowUp className="size-3.5" aria-hidden />
  if (direction === 'desc') return <ArrowDown className="size-3.5" aria-hidden />
  return <ArrowUpDown className="size-3.5 opacity-50" aria-hidden />
}

function HeaderCell<T>({ header }: { header: Header<T, unknown> }) {
  if (header.isPlaceholder) return <TableHead />
  const content = flexRender(header.column.columnDef.header, header.getContext())
  if (!header.column.getCanSort()) return <TableHead>{content}</TableHead>
  const direction = header.column.getIsSorted()
  const ariaSort = direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'
  return (
    <TableHead aria-sort={ariaSort}>
      <button
        type="button"
        onClick={header.column.getToggleSortingHandler()}
        className="-ml-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:bg-slate-100 hover:text-foreground"
      >
        {content}
        <SortIcon direction={direction} />
      </button>
    </TableHead>
  )
}

/** Searchable, sortable, paginated table (10/20/50 rows per page) with an empty state. */
export function DataTable<T>({
  columns,
  data,
  searchPlaceholder = 'Tìm kiếm…',
  toolbar,
  emptyTitle = 'Chưa có dữ liệu',
  emptyDescription,
  onRowClick,
  rowProps,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')

  const table = useReactTable<T>({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: foldedIncludes,
    initialState: { pagination: { pageSize: 10 } },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })
  const rows = table.getRowModel().rows

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="pl-8"
          />
        </div>
        {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
      </div>

      {data.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Không tìm thấy kết quả phù hợp"
          description="Thử từ khóa khác hoặc xóa ô tìm kiếm."
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border bg-white">
            <Table>
              <TableHeader className="bg-slate-50">
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id}>
                    {group.headers.map((header) => (
                      <HeaderCell key={header.id} header={header} />
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const extra = rowProps?.(row.original)
                  return (
                    <TableRow
                      key={row.id}
                      {...extra}
                      onClick={onRowClick ? () => onRowClick(row.original) : extra?.onClick}
                      className={cn(onRowClick && 'cursor-pointer', extra?.className)}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <DataTablePagination table={table} />
        </>
      )}
    </div>
  )
}
