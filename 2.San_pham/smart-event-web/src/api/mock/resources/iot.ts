import type { Db, Reading } from '@/domain'
import type { Api } from '../../types'
import { withLatency } from '../delay'
import { getDb, saveDb } from '../store'
import { matches, read, readById } from '../util'

/** Readings kept per device, so a long-running simulator cannot grow storage without bound. */
export const MAX_READINGS_PER_DEVICE = 60

/** Drops all but the newest `MAX_READINGS_PER_DEVICE` readings of each device (rows are appended in time order). */
function trimReadings(readings: Reading[]): Reading[] {
  const seen = new Map<string, number>()
  const kept: Reading[] = []
  for (let i = readings.length - 1; i >= 0; i--) {
    const r = readings[i] as Reading
    const n = (seen.get(r.deviceId) ?? 0) + 1
    seen.set(r.deviceId, n)
    if (n <= MAX_READINGS_PER_DEVICE) kept.push(r)
  }
  return kept.reverse()
}

function ingest(db: Db, readings: Reading[]): void {
  const devices = new Map(db.devices.map((d) => [d.id, d]))
  for (const r of readings) {
    const device = devices.get(r.deviceId)
    if (!device) continue
    if (Date.parse(r.at) > Date.parse(device.lastSeen)) device.lastSeen = r.at
    if (device.status === 'offline') device.status = 'online'
  }
  db.readings = trimReadings([...db.readings, ...readings.map((r) => ({ ...r }))])
}

export const iot: Api['iot'] = {
  list: (params) => read((db) => db.devices.filter((d) => matches(d, params))),
  get: (id) => readById((db) => db.devices, 'thiết bị', id),
  zones: (params) => read((db) => db.zones.filter((z) => matches(z, params))),
  readings: ({ eventId, zoneId }) =>
    read((db) => {
      const zoneIds = new Set(db.zones.filter((z) => matches(z, { eventId })).map((z) => z.id))
      return db.readings.filter((r) => zoneIds.has(r.zoneId) && (!zoneId || r.zoneId === zoneId))
    }),
  ingestReadings: (readings) =>
    withLatency(() => {
      const db = getDb()
      ingest(db, readings)
      saveDb(db, { scope: 'iot' })
    }),
}
