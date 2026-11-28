import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const TicketsPage = lazyPage(() => import('./pages/TicketsPage'), 'TicketsPage')

/** Routes of the tickets module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <TicketsPage /> }]
