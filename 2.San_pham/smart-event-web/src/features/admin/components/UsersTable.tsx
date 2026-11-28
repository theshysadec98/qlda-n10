import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '@/components/DataTable'
import type { User } from '@/domain'
import { ROLE_LABEL } from '@/lib/permissions'
import { linkedProfile } from '../lib'

const COLUMNS: ColumnDef<User, unknown>[] = [
  { accessorKey: 'name', header: 'Họ tên', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
  { accessorKey: 'email', header: 'Email' },
  { id: 'role', header: 'Vai trò', accessorFn: (u) => ROLE_LABEL[u.role] },
  {
    id: 'profile',
    header: 'Hồ sơ liên kết',
    accessorFn: (u) => linkedProfile(u) ?? '—',
    cell: ({ getValue }) => <span className="text-muted-foreground">{String(getValue())}</span>,
  },
]

/** Demo user accounts with their role. */
export function UsersTable({ users }: { users: User[] }) {
  return <DataTable columns={COLUMNS} data={users} searchPlaceholder="Tìm người dùng…" emptyTitle="Chưa có người dùng" />
}
