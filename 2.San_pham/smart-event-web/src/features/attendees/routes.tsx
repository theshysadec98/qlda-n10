import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const AttendeesPage = lazyPage(() => import('./pages/AttendeesPage'), 'AttendeesPage')

/** Routes of the attendees module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <AttendeesPage /> }]
