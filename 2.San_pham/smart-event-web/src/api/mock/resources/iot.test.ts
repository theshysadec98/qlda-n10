import { beforeEach, describe, expect, it } from 'vitest'
import type { Reading } from '@/domain'
import { mockApi as api } from '../index'
import { getDb, resetDb, subscribe, type DataChange } from '../store'

beforeEach(() => {
  localStorage.clear()
  resetDb()
})

const reading = (deviceId: string, zoneId: string, at: string, people: number): Reading => ({ deviceId, zoneId, at, people })

describe('iot.ingestReadings', () => {
  it('appends readings and updates the device lastSeen, without an audit log', async () => {
    const before = getDb()
    const logs = before.auditLogs.length
    const count = before.readings.length
    const at = new Date(Date.now() + 60_000).toISOString()
    await api.iot.ingestReadings([reading('dev-e1-01', 'z-e1-01', at, 123)])
    const db = getDb()
    expect(db.readings).toHaveLength(count + 1)
    expect(db.readings.at(-1)).toEqual(reading('dev-e1-01', 'z-e1-01', at, 123))
    expect(db.devices.find((d) => d.id === 'dev-e1-01')?.lastSeen).toBe(at)
    expect(db.auditLogs).toHaveLength(logs)
  })

  it('brings an offline device that reports back online and keeps warnings', async () => {
    const at = new Date().toISOString()
    await api.iot.ingestReadings([reading('dev-e1-04', 'z-e1-04', at, 10), reading('dev-e1-08', 'z-e1-02', at, 10)])
    const devices = getDb().devices
    expect(devices.find((d) => d.id === 'dev-e1-04')?.status).toBe('online')
    expect(devices.find((d) => d.id === 'dev-e1-08')?.status).toBe('warning')
  })

  it('keeps only the latest 60 readings per device', async () => {
    const base = Date.now()
    const batch = Array.from({ length: 100 }, (_, i) => reading('dev-e1-01', 'z-e1-01', new Date(base + i * 1000).toISOString(), i))
    await api.iot.ingestReadings(batch)
    const own = getDb().readings.filter((r) => r.deviceId === 'dev-e1-01')
    expect(own).toHaveLength(60)
    expect(own.map((r) => r.people)).toEqual(batch.slice(40).map((r) => r.people))
    expect(getDb().readings.filter((r) => r.deviceId === 'dev-e1-05').length).toBeGreaterThan(0)
  })

  it('notifies subscribers with the iot scope; other saves default to all', async () => {
    const changes: DataChange[] = []
    const off = subscribe((change) => changes.push(change))
    await api.iot.ingestReadings([reading('dev-e1-01', 'z-e1-01', new Date().toISOString(), 1)])
    await api.events.create({ name: 'Mới', venue: 'HN', startAt: '2031-01-01T01:00:00.000Z', endAt: '2031-01-01T09:00:00.000Z', capacity: 10 })
    off()
    expect(changes).toEqual([{ scope: 'iot' }, { scope: 'all' }])
  })
})
