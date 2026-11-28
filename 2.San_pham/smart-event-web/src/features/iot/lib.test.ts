import type { Device, Reading, Zone } from '@/domain'
import { deriveAlerts, deviceRows, formatRelativeTime, zoneSnapshots } from './lib'

const zone = (id: string, name: string, capacity: number): Zone => ({ id, eventId: 'e1', name, capacity, x: 0, y: 0, w: 10, h: 10 })
const device = (id: string, zoneId: string, status: Device['status'], lastSeen: string, kind: Device['kind'] = 'beacon'): Device =>
  ({ id, eventId: 'e1', zoneId, kind, status, lastSeen })
const people = (zoneId: string, at: string, n: number): Reading => ({ deviceId: 'd', zoneId, at, people: n })
const temp = (zoneId: string, at: string, t: number): Reading => ({ deviceId: 't', zoneId, at, temperature: t })

const Z = [zone('a', 'Sảnh', 100), zone('b', 'Hội trường', 200), zone('c', 'Kho', 50)]

describe('zoneSnapshots', () => {
  it('takes the latest people and temperature reading of each zone, whatever the order', () => {
    const readings = [
      people('a', '2026-11-23T08:05:00Z', 95),
      people('a', '2026-11-23T08:00:00Z', 10),
      temp('a', '2026-11-23T08:01:00Z', 27.5),
      temp('a', '2026-11-23T07:00:00Z', 30),
      people('b', '2026-11-23T08:00:00Z', 150),
    ]
    const [a, b, c] = zoneSnapshots(Z, readings)
    expect(a).toMatchObject({ people: 95, temperature: 27.5, at: '2026-11-23T08:05:00Z', load: { level: 'over' } })
    expect(a?.load?.pct).toBeCloseTo(95)
    expect(b).toMatchObject({ people: 150, temperature: null, load: { level: 'busy' } })
    expect(c).toMatchObject({ zone: Z[2], people: null, temperature: null, at: null, load: null })
  })
})

describe('deriveAlerts', () => {
  it('lists over and busy zones and offline devices, newest first; quiet zones and online devices raise nothing', () => {
    const snapshots = zoneSnapshots(Z, [
      people('a', '2026-11-23T08:05:00Z', 92),
      people('b', '2026-11-23T08:10:00Z', 150),
      people('c', '2026-11-23T08:20:00Z', 5),
    ])
    const devices = [
      device('dev-1', 'c', 'offline', '2026-11-23T08:07:00Z', 'people_counter'),
      device('dev-2', 'a', 'online', '2026-11-23T08:30:00Z'),
      device('dev-3', 'a', 'warning', '2026-11-23T08:30:00Z'),
    ]
    const alerts = deriveAlerts(snapshots, devices, Z)
    expect(alerts.map((a) => [a.kind, a.severity, a.at])).toEqual([
      ['zone_busy', 'warning', '2026-11-23T08:10:00Z'],
      ['device_offline', 'warning', '2026-11-23T08:07:00Z'],
      ['zone_over', 'danger', '2026-11-23T08:05:00Z'],
    ])
    expect(alerts[2]).toMatchObject({ title: 'Sảnh quá tải', description: '92/100 người (92%)' })
    expect(alerts[1]).toMatchObject({ title: 'Thiết bị dev-1 mất kết nối', description: 'Đếm người · Kho' })
  })

  it('is empty without zones and devices', () => {
    expect(deriveAlerts([], [], [])).toEqual([])
  })
})

describe('deviceRows', () => {
  it('joins the zone name, with a dash for an unknown zone', () => {
    const rows = deviceRows([device('d1', 'b', 'online', '2026-11-23T08:00:00Z'), device('d2', 'x', 'online', '2026-11-23T08:00:00Z')], Z)
    expect(rows.map((r) => r.zoneName)).toEqual(['Hội trường', '—'])
  })
})

describe('formatRelativeTime', () => {
  it('says how long ago in Vietnamese', () => {
    const now = new Date('2026-11-23T08:10:00Z')
    expect(formatRelativeTime('2026-11-23T08:07:00Z', now)).toBe('3 phút trước')
    expect(formatRelativeTime('2026-11-23T05:10:00Z', now)).toBe('3 giờ trước')
  })
})
