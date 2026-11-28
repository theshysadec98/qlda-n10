import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const BudgetPage = lazyPage(() => import('./pages/BudgetPage'), 'BudgetPage')

/** Routes of the budget module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <BudgetPage /> }]
