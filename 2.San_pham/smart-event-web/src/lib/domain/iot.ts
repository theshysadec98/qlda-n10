import type { Reading, Zone } from '@/domain'

export type ZoneLoadLevel = 'normal' | 'busy' | 'over'

/** Occupancy of a zone: busy from 70%, over from 90%. Zero capacity is over as soon as anyone is present. */
export function zoneLoad(people: number, capacity: number): { pct: number; level: ZoneLoadLevel } {
  if (capacity === 0) return { pct: 0, level: people > 0 ? 'over' : 'normal' }
  const pct = (people / capacity) * 100
  return { pct, level: pct >= 90 ? 'over' : pct >= 70 ? 'busy' : 'normal' }
}

/** Latest people count per zone id (by reading time). Temperature-only readings are skipped. */
export function latestPeopleByZone(readings: readonly Reading[]): Map<string, number> {
  const latest = new Map<string, Reading>()
  for (const r of readings) {
    if (r.people === undefined) continue
    const prev = latest.get(r.zoneId)
    if (!prev || Date.parse(r.at) > Date.parse(prev.at)) latest.set(r.zoneId, r)
  }
  return new Map([...latest].map(([zoneId, r]) => [zoneId, r.people ?? 0]))
}

/** Zones whose latest people reading puts them at load level `over`; zones without readings are skipped. */
export function overloadedZones(zones: readonly Zone[], readings: readonly Reading[]): Zone[] {
  const people = latestPeopleByZone(readings)
  return zones.filter((z) => {
    const count = people.get(z.id)
    return count !== undefined && zoneLoad(count, z.capacity).level === 'over'
  })
}
