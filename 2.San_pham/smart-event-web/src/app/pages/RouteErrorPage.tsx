import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom'
import { ErrorState } from '@/components/ErrorState'

/** Route-level error boundary (`errorElement`): a crashing page shows an error state, not a blank screen. */
export function RouteErrorPage() {
  const error = useRouteError()
  const navigate = useNavigate()
  const shown = isRouteErrorResponse(error) ? new Error(error.statusText) : error
  return (
    <div className="mx-auto max-w-2xl py-10">
      <ErrorState title="Trang gặp sự cố" error={shown} onRetry={() => navigate(0)} />
    </div>
  )
}
