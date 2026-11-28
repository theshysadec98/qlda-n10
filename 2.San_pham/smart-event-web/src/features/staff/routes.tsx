import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const StaffPage = lazyPage(() => import('./pages/StaffPage'), 'StaffPage')

/** Routes of the staff module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <StaffPage /> }]
