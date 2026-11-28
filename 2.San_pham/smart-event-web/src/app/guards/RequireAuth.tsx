import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSession } from '@/stores/session'

/** Sends logged-out visitors to `/login`, remembering where they wanted to go. */
export function RequireAuth() {
  const user = useSession((s) => s.user)
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}
