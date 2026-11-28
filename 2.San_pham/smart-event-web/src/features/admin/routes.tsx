import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const AdminPage = lazyPage(() => import('./pages/AdminPage'), 'AdminPage')

/** Routes of the admin module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <AdminPage /> }]
