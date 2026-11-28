import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const ProgramPage = lazyPage(() => import('./pages/ProgramPage'), 'ProgramPage')

/** Routes of the program module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <ProgramPage /> }]
