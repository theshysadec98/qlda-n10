import type { RouteObject } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

const FeedbackPage = lazyPage(() => import('./pages/FeedbackPage'), 'FeedbackPage')

/** Routes of the feedback module, relative to its sidebar path. */
export const routes: RouteObject[] = [{ index: true, element: <FeedbackPage /> }]
