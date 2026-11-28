import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from '@/app/layout/Sidebar'
import { Topbar } from '@/app/layout/Topbar'
import { LoadingState } from '@/components/LoadingState'
import { useIotSimulatorRunner } from '@/features/iot/useIotSimulatorRunner'

/** App shell: fixed sidebar on desktop (drawer on mobile), top bar, and the routed page. Hosts the IoT simulator. */
export function AppLayout() {
  useIotSimulatorRunner()
  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r md:block">
        <Sidebar />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Suspense fallback={<LoadingState />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  )
}
