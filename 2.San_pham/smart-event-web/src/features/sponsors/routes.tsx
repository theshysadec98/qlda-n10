import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const SponsorsPage = lazyPage(() => import('./pages/SponsorsPage'), 'SponsorsPage')

/** Routes of the sponsors module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <SponsorsPage /> }]
