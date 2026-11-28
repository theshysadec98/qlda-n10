import { Map as MapIcon } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { can } from '@/lib/permissions'
import { useSession } from '@/stores/session'
import { useIotData } from '../hooks'
import { deriveAlerts, deviceRows, zoneSnapshots } from '../lib'
import { AlertList } from './AlertList'
import { DeviceTable } from './DeviceTable'
import { FloorPlan } from './FloorPlan'
import { SimulatorToggle } from './SimulatorToggle'

/** Live IoT view of the current event (map, alerts, devices); managers can pause the simulator. */
export function IotOverview() {
  const eventId = useSession((s) => s.eventId)
  const role = useSession((s) => s.user?.role)
  const state = useIotData(eventId)
  const canManage = role !== undefined && can(role, 'iot', 'manage')

  return (
    <>
      <PageHeader
        title="IoT & Thiết bị"
        description="Mật độ người và nhiệt độ theo khu vực, cập nhật mỗi 3 giây từ cảm biến."
        actions={
          <>
            <SimulatedBadge />
            {canManage && <SimulatorToggle />}
          </>
        }
      />
      <QueryGate state={state}>
        {({ zones, devices, readings }) => {
          if (zones.length === 0) {
            return (
              <EmptyState
                icon={MapIcon}
                title="Chưa có sơ đồ khu vực"
                description="Sự kiện này chưa được khai báo khu vực và thiết bị IoT."
              />
            )
          }
          const now = new Date()
          const snapshots = zoneSnapshots(zones, readings)
          return (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="min-w-0 lg:col-span-2">
                  <FloorPlan snapshots={snapshots} />
                </div>
                <AlertList alerts={deriveAlerts(snapshots, devices, zones)} now={now} />
              </div>
              <DeviceTable rows={deviceRows(devices, zones)} now={now} />
            </div>
          )
        }}
      </QueryGate>
    </>
  )
}
