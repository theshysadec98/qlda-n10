import { useEffect } from 'react'
import { toast } from 'sonner'
import { api } from '@/api'
import { can } from '@/lib/permissions'
import { startIotSimulator } from '@/simulators/iot'
import { useSession } from '@/stores/session'
import { useIotSimulatorStore } from './simulatorStore'

/**
 * Runs the IoT simulator for the current event while a user who may view IoT is signed in and the
 * simulator is not paused; each tick is stored through `api.iot.ingestReadings`. Restarts on event
 * change, stops on pause, logout or unmount. Mount once (in the app layout).
 */
export function useIotSimulatorRunner(): void {
  const role = useSession((s) => s.user?.role)
  const eventId = useSession((s) => s.eventId)
  const running = useIotSimulatorStore((s) => s.running)
  const active = running && role !== undefined && can(role, 'iot')

  useEffect(() => {
    if (!active) return
    let stop: (() => void) | undefined
    let cancelled = false
    // Zones/devices are read once per start (not via queries), so ticks refreshing IoT data never restart the walk.
    void Promise.all([api.iot.zones({ eventId }), api.iot.list({ eventId })])
      .then(([zones, devices]) => {
        if (cancelled || zones.length === 0 || devices.length === 0) return
        stop = startIotSimulator({
          eventId,
          zones,
          devices,
          onTick: (readings) => {
            if (readings.length > 0) void api.iot.ingestReadings(readings).catch((e: unknown) => console.error('[IoT simulator] Không lưu được dữ liệu cảm biến', e))
          },
        })
      })
      .catch((e: unknown) => {
        console.error('[IoT simulator] Không tải được khu vực/thiết bị', e)
        if (!cancelled) toast.error('Không khởi động được mô phỏng IoT')
      })
    return () => {
      cancelled = true
      stop?.()
    }
  }, [active, eventId])
}
