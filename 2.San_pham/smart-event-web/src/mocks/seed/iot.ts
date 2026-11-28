import type { Device, DeviceKind, DeviceStatus, Reading, Zone } from '@/domain'
import { iso, must, pad, type Builder } from './ctx'

/** [name, capacity] — laid out on a 3x2 floor-plan grid. */
const ZONES = [
  ['Sảnh đón tiếp', 400],
  ['Hội trường chính', 600],
  ['Khu triển lãm', 350],
  ['Phòng Workshop', 150],
  ['Khu ăn uống', 300],
  ['Khu VIP', 80],
] as const

const KINDS: DeviceKind[] = ['people_counter', 'temp_sensor', 'nfc_gate', 'beacon']
const READING_POINTS = 24
const READING_STEP_MIN = 15

function statusOf(index: number): DeviceStatus {
  if (index === 3) return 'offline'
  if (index === 7 || index === 11) return 'warning'
  return 'online'
}

/** Zones, devices and recent readings (e1 only; other events show the empty state). */
export const buildIot: Builder = (rng, ctx) => {
  const zones: Zone[] = ZONES.map(([name, capacity], i) => ({
    id: `z-e1-${pad(i + 1, 2)}`,
    eventId: 'e1',
    name,
    capacity,
    x: 2 + (i % 3) * 33,
    y: 5 + Math.floor(i / 3) * 45,
    w: 30,
    h: 40,
  }))

  const devices: Device[] = Array.from({ length: 14 }, (_, i) => {
    const status = statusOf(i)
    return {
      id: `dev-e1-${pad(i + 1, 2)}`,
      eventId: 'e1',
      zoneId: must(zones[i % zones.length]).id,
      kind: KINDS[i % KINDS.length] ?? 'beacon',
      status,
      lastSeen: iso(ctx.minutesAgo(status === 'offline' ? 190 : rng.int(0, 4))),
    }
  })

  const readings: Reading[] = []
  for (const device of devices) {
    const zone = zones.find((z) => z.id === device.zoneId)
    if (!zone) continue
    const lastSeen = Date.parse(device.lastSeen)
    const load = 0.2 + rng.next() * 0.6
    for (let p = READING_POINTS - 1; p >= 0; p--) {
      // Newest reading (p = 0) is exactly at lastSeen, so every device has a current value.
      const at = new Date(lastSeen - p * READING_STEP_MIN * 60_000)
      const base = { deviceId: device.id, zoneId: zone.id, at: iso(at) }
      if (device.kind === 'temp_sensor') {
        readings.push({ ...base, temperature: Math.round((24 + rng.next() * 4 + (device.status === 'warning' ? 5 : 0)) * 10) / 10 })
      } else {
        const people = Math.round(zone.capacity * Math.min(1, load + (rng.next() - 0.5) * 0.2))
        readings.push({ ...base, people })
      }
    }
  }
  return { zones, devices, readings }
}
