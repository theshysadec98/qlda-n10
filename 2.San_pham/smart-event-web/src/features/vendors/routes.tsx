import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const VendorsPage = lazyPage(() => import('./pages/VendorsPage'), 'VendorsPage')

/** Routes of the vendors module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <VendorsPage /> }]
