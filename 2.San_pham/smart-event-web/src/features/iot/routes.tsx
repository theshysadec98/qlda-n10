import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const IotPage = lazyPage(() => import('./pages/IotPage'), 'IotPage')

/** Routes of the IoT module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <IotPage /> }]
