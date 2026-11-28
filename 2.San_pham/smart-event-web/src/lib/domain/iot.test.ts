import { describe, expect, it } from 'vitest'
import type { Reading, Zone } from '@/domain'
import { overloadedZones, zoneLoad } from './iot'

describe('zoneLoad', () => {
  it('is busy from 70%', () => expect(zoneLoad(70, 100).level).toBe('busy'))
  it('is normal below 70%', () => expect(zoneLoad(69, 100).level).toBe('normal'))
  it('is over from 90%', () => {
    expect(zoneLoad(95, 100).level).toBe('over')
    expect(zoneLoad(90, 100).level).toBe('over')
  })
  it('handles zero capacity', () => {
    expect(zoneLoad(0, 0)).toEqual({ pct: 0, level: 'normal' })
    expect(zoneLoad(3, 0).level).toBe('over')
  })
})

describe('overloadedZones', () => {
  const zone = (id: string, capacity: number): Zone => ({ id, eventId: 'e1', name: id, capacity, x: 0, y: 0, w: 10, h: 10 })
  const reading = (zoneId: string, at: string, people?: number): Reading => ({
    deviceId: `d-${zoneId}`,
    zoneId,
    at,
    ...(people === undefined ? {} : { people }),
  })

  it('judges each zone by its latest people reading', () => {
    const zones = [zone('z1', 100), zone('z2', 100)]
    const readings = [
      reading('z1', '2026-11-23T08:00:00Z', 95),
      reading('z1', '2026-11-23T09:00:00Z', 50),
      reading('z2', '2026-11-23T08:00:00Z', 50),
      reading('z2', '2026-11-23T09:00:00Z', 92),
    ]
    expect(overloadedZones(zones, readings).map((z) => z.id)).toEqual(['z2'])
  })

  it('ignores temperature-only readings and zones without readings', () => {
    const zones = [zone('z1', 100), zone('z2', 100)]
    const readings = [reading('z1', '2026-11-23T08:00:00Z', 95), reading('z1', '2026-11-23T09:00:00Z')]
    expect(overloadedZones(zones, readings).map((z) => z.id)).toEqual(['z1'])
    expect(overloadedZones(zones, [])).toEqual([])
  })
})
