import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const CheckInPage = lazyPage(() => import('./pages/CheckInPage'), 'CheckInPage')

/** Routes of the checkin module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <CheckInPage /> }]
