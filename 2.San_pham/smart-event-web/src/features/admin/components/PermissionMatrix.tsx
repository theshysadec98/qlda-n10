import { Info } from 'lucide-react'
import { ROLES } from '@/domain'
import { MODULE_KEYS, MODULE_META, ROLE_LABEL } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { permissionCell, type PermissionCell } from '../lib'

const CELL: Record<PermissionCell, { label: string; className: string }> = {
  manage: { label: 'Quản lý', className: 'bg-indigo-600 text-white' },
  view: { label: 'Xem', className: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200 ring-inset' },
  none: { label: '—', className: 'text-slate-300' },
}

/** Read-only role × module matrix rendered straight from `PERMISSIONS`. */
export function PermissionMatrix() {
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Info className="size-4 shrink-0" aria-hidden />
        <span>
          Chỉ đọc. Ma trận đọc từ <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">src/lib/permissions.ts</code>
        </span>
      </p>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table aria-label="Ma trận phân quyền" className="w-full min-w-[880px] text-sm">
          <thead>
            <tr className="border-b bg-slate-50">
              <th scope="col" className="sticky left-0 bg-slate-50 px-3 py-2 text-left font-medium">Vai trò</th>
              {MODULE_KEYS.map((key) => (
                <th key={key} scope="col" className="px-1 py-2 text-center text-xs font-medium text-slate-600">
                  {MODULE_META[key].label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROLES.map((role) => (
              <tr key={role} className="border-b last:border-b-0">
                <th scope="row" className="sticky left-0 bg-white px-3 py-2 text-left font-medium whitespace-nowrap">
                  {ROLE_LABEL[role]}
                </th>
                {MODULE_KEYS.map((key) => {
                  const cell = CELL[permissionCell(role, key)]
                  return (
                    <td key={key} className="px-1 py-2 text-center">
                      <span className={cn('inline-block rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap', cell.className)}>
                        {cell.label}
                      </span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
