import { Suspense } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { RequireAuth } from '@/app/guards/RequireAuth'
import { AppLayout } from '@/app/layout/AppLayout'
import { ForbiddenPage } from '@/app/pages/ForbiddenPage'
import { NotFoundPage } from '@/app/pages/NotFoundPage'
import { RouteErrorPage } from '@/app/pages/RouteErrorPage'
import { moduleRoutes } from '@/app/routes/moduleRoutes'
import { LoadingState } from '@/components/LoadingState'
import { lazyPage } from '@/lib/lazyPage'

export { DATA_ROUTER_FUTURE, ROUTER_FUTURE } from '@/app/routes/future'

const LoginPage = lazyPage(() => import('@/features/auth/LoginPage'), 'LoginPage')

/**
 * The whole route tree: `/login` is public; everything else needs a session and renders inside the
 * app shell. A crashing page is caught by the nested `errorElement`, so the shell stays usable.
 */
export const appRoutes: RouteObject[] = [
  {
    path: '/login',
    errorElement: <RouteErrorPage />,
    element: (
      <Suspense fallback={<LoadingState />}>
        <LoginPage />
      </Suspense>
    ),
  },
  {
    path: '/',
    element: <RequireAuth />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            errorElement: <RouteErrorPage />,
            children: [
              { index: true, element: <Navigate to="/dashboard" replace /> },
              ...moduleRoutes,
              { path: '403', element: <ForbiddenPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]
