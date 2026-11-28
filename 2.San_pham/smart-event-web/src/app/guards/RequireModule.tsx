import type { ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { can, type Action, type ModuleKey } from '@/lib/permissions'
import { useSession } from '@/stores/session'

interface RequireModuleProps {
  module: ModuleKey
  /** Minimum permission, default `view`. */
  action?: Action
  /** Defaults to the nested routes (`<Outlet />`). */
  children?: ReactNode
}

/**
 * Renders its content only when the current role may access `module`; otherwise redirects to `/403`
 * before any page (and its queries) mounts. Must sit under `RequireAuth`.
 */
export function RequireModule({ module, action = 'view', children }: RequireModuleProps) {
  const role = useSession((s) => s.user?.role)
  if (!role || !can(role, module, action)) return <Navigate to="/403" replace />
  return children ?? <Outlet />
}
