import { useState } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { createQueryClient } from '@/app/queryClient'
import { appRoutes, DATA_ROUTER_FUTURE, ROUTER_FUTURE } from '@/app/router'

/** Application root: global providers around the route tree. */
export function App() {
  const [queryClient] = useState(createQueryClient)
  const [router] = useState(() => createBrowserRouter(appRoutes, { future: DATA_ROUTER_FUTURE }))

  return (
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} future={ROUTER_FUTURE} />
    </AppProviders>
  )
}
