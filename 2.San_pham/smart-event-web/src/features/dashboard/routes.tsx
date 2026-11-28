import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const DashboardPage = lazyPage(() => import('./pages/DashboardPage'), 'DashboardPage')

/** Routes of the dashboard module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <DashboardPage /> }]
