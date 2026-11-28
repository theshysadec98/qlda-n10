import type { RouteObject } from 'react-router-dom'
import { RequireModule } from '@/app/guards/RequireModule'
import { routes as adminRoutes } from '@/features/admin/routes'
import { routes as analyticsRoutes } from '@/features/analytics/routes'
import { routes as attendeesRoutes } from '@/features/attendees/routes'
import { routes as budgetRoutes } from '@/features/budget/routes'
import { routes as checkinRoutes } from '@/features/checkin/routes'
import { routes as dashboardRoutes } from '@/features/dashboard/routes'
import { routes as eventsRoutes } from '@/features/events/routes'
import { routes as feedbackRoutes } from '@/features/feedback/routes'
import { routes as iotRoutes } from '@/features/iot/routes'
import { routes as programRoutes } from '@/features/program/routes'
import { routes as sponsorsRoutes } from '@/features/sponsors/routes'
import { routes as staffRoutes } from '@/features/staff/routes'
import { routes as ticketsRoutes } from '@/features/tickets/routes'
import { routes as vendorsRoutes } from '@/features/vendors/routes'
import { lazyPage } from '@/lib/lazyPage'
import { MODULE_KEYS, MODULE_META, type ModuleKey } from '@/lib/permissions'

const PlaceholderPage = lazyPage(() => import('@/app/pages/PlaceholderPage'), 'PlaceholderPage')

/**
 * Routes of each built feature, **relative to** `MODULE_META[key].path` (e.g. `{ index: true }`,
 * `{ path: ':id' }`). A feature exports `routes: RouteObject[]` from `features/<key>/routes.tsx` with
 * pages loaded through `lazyPage`, and registers it here with one line:
 * `import { routes as eventsRoutes } from '@/features/events/routes'` → `events: eventsRoutes`.
 */
const FEATURE_ROUTES: Partial<Record<ModuleKey, RouteObject[]>> = {
  dashboard: dashboardRoutes,
  events: eventsRoutes,
  program: programRoutes,
  attendees: attendeesRoutes,
  tickets: ticketsRoutes,
  checkin: checkinRoutes,
  staff: staffRoutes,
  vendors: vendorsRoutes,
  sponsors: sponsorsRoutes,
  budget: budgetRoutes,
  feedback: feedbackRoutes,
  iot: iotRoutes,
  admin: adminRoutes,
  analytics: analyticsRoutes,
}

function placeholderRoutes(module: ModuleKey): RouteObject[] {
  return [{ index: true, element: <PlaceholderPage module={module} /> }]
}

/**
 * One route per module at its sidebar path, guarded by the permission matrix so that no feature can
 * forget its guard. Modules without a feature yet show a "Đang phát triển" placeholder.
 */
export const moduleRoutes: RouteObject[] = MODULE_KEYS.map((module) => ({
  path: MODULE_META[module].path,
  element: <RequireModule module={module} />,
  children: FEATURE_ROUTES[module] ?? placeholderRoutes(module),
}))
