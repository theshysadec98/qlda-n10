import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { api, qk } from '@/api'
import type { Zone } from '@/domain'
import { overloadedZones } from '@/lib/domain/iot'
import { useCombinedQueries } from '@/lib/query/useCombinedQueries'

/** Zones of `eventId` (floor-plan rectangles with capacities). */
export function useZones(eventId: string, enabled = true) {
  const p = { eventId }
  return useQuery({ queryKey: qk.iot.zones(p), queryFn: () => api.iot.zones(p), enabled })
}

/** All stored readings of the zones of `eventId` (refreshed on every simulator tick). */
export function useReadings(eventId: string, enabled = true) {
  const p = { eventId }
  return useQuery({ queryKey: qk.iot.readings(p), queryFn: () => api.iot.readings(p), enabled })
}

/** Zones of `eventId` whose latest people reading is at load level `over`. */
export function useOverloadedZones(eventId: string, enabled: boolean): Zone[] {
  const zones = useZones(eventId, enabled)
  const readings = useReadings(eventId, enabled)
  return useMemo(() => overloadedZones(zones.data ?? [], readings.data ?? []), [zones.data, readings.data])
}

/** Zones, devices and readings of `eventId`: everything the IoT page renders. */
export function useIotData(eventId: string) {
  const p = { eventId }
  return useCombinedQueries({
    zones: { queryKey: qk.iot.zones(p), queryFn: () => api.iot.zones(p) },
    devices: { queryKey: qk.iot.list(p), queryFn: () => api.iot.list(p) },
    readings: { queryKey: qk.iot.readings(p), queryFn: () => api.iot.readings(p) },
  })
}
