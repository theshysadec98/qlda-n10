import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { qk, subscribeToDataChanges } from '@/api'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'

interface AppProvidersProps {
  queryClient: QueryClient
  children: ReactNode
}

/**
 * Global providers: React Query (refreshed on every data change; simulator readings only refresh IoT
 * queries, which include the alert bell, and AI staffing suggestions), tooltips and toasts.
 */
export function AppProviders({ queryClient, children }: AppProvidersProps) {
  useEffect(
    () =>
      subscribeToDataChanges(({ scope }) => {
        if (scope !== 'iot') {
          void queryClient.invalidateQueries()
          return
        }
        void queryClient.invalidateQueries({ queryKey: qk.iot.all })
        // AI staffing suggestions are computed from the latest readings.
        void queryClient.invalidateQueries({ queryKey: ['ai', 'staffing'] })
      }),
    [queryClient],
  )

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {children}
        <Toaster position="bottom-right" richColors closeButton />
      </TooltipProvider>
    </QueryClientProvider>
  )
}
