import type { RouteObject } from 'react-router-dom'
import { RequireModule } from '@/app/guards/RequireModule'
import { lazyPage } from '@/lib/lazyPage'

const EventsPage = lazyPage(() => import('./pages/EventsPage'), 'EventsPage')
const EventWizardPage = lazyPage(() => import('./pages/EventWizardPage'), 'EventWizardPage')
const EventDetailPage = lazyPage(() => import('./pages/EventDetailPage'), 'EventDetailPage')

/** Routes of the events module, relative to its sidebar path. `new` must stay before `:eventId`. */
export const routes: RouteObject[] = [
  { index: true, element: <EventsPage /> },
  {
    path: 'new',
    element: (
      <RequireModule module="events" action="manage">
        <EventWizardPage />
      </RequireModule>
    ),
  },
  { path: ':eventId', element: <EventDetailPage /> },
]
