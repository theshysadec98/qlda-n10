import { NavLink } from 'react-router-dom'
import { Brand } from '@/components/Brand'
import { MODULE_META, modulesFor, ROLE_LABEL } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { useSession } from '@/stores/session'

interface SidebarProps {
  /** Called after a link is clicked (closes the mobile drawer). */
  onNavigate?: () => void
}

const LINK_BASE =
  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-[3px] focus-visible:ring-indigo-200 focus-visible:outline-none'

/** Brand plus the modules the current role may view, in matrix order. */
export function Sidebar({ onNavigate }: SidebarProps) {
  const role = useSession((s) => s.user?.role)
  const modules = role ? modulesFor(role) : []

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center border-b px-5">
        <Brand />
      </div>
      <nav aria-label="Điều hướng chính" className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {modules.map((key) => {
            const { label, path, icon: Icon } = MODULE_META[key]
            return (
              <li key={key}>
                <NavLink
                  to={path}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      LINK_BASE,
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )
                  }
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  {label}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>
      {role && (
        <div className="border-t px-5 py-4 text-xs text-muted-foreground">
          Đang xem với vai trò{' '}
          <span className="font-medium text-slate-700">{ROLE_LABEL[role]}</span>
        </div>
      )}
    </div>
  )
}
