import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const AnalyticsPage = lazyPage(() => import('./pages/AnalyticsPage'), 'AnalyticsPage')

/** Routes of the analytics module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <AnalyticsPage /> }]
