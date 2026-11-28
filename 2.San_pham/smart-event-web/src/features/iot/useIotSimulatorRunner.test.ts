import { act, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { toast } from 'sonner'
import { api, resetDemoData } from '@/api'
import { getDb, saveDb } from '@/api/mock/store'
import { demoUser } from '@/test/fixtures'
import { useSession } from '@/stores/session'
import { useIotSimulatorStore } from './simulatorStore'
import { useIotSimulatorRunner } from './useIotSimulatorRunner'

const readingCount = () => getDb().readings.length

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  resetDemoData()
  useIotSimulatorStore.setState({ running: true })
  useSession.setState({ user: demoUser('organizer'), eventId: 'e1' })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/** Gives e2 a copy of the e1 zones and devices (ids suffixed), so a second event can run the simulator. */
function seedSecondEventIot(): Set<string> {
  const db = getDb()
  const zones = db.zones.filter((z) => z.eventId === 'e1').map((z) => ({ ...z, id: `${z.id}-b`, eventId: 'e2' }))
  const devices = db.devices
    .filter((d) => d.eventId === 'e1')
    .map((d) => ({ ...d, id: `${d.id}-b`, zoneId: `${d.zoneId}-b`, eventId: 'e2' }))
  db.zones.push(...zones)
  db.devices.push(...devices)
  saveDb(db)
  return new Set(zones.map((z) => z.id))
}

/** Advances fake time by `ms`, then lets the zero-latency mock API answer. */
async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
    // The mock answers after a zero-delay timeout; nested inside the ticker it is clamped (HTML timer rules), so flush a few ms.
    await vi.advanceTimersByTimeAsync(10)
  })
}

describe('useIotSimulatorRunner', () => {
  it('ingests a batch of readings every 3000 ms', async () => {
    const { unmount } = renderHook(() => useIotSimulatorRunner())
    await advance(0)
    const before = readingCount()
    await advance(3000)
    expect(readingCount()).toBeGreaterThan(before)
    const after = readingCount()
    unmount()
    await advance(6000)
    expect(readingCount()).toBe(after)
  })

  it('does not ingest while paused, resumes when toggled back', async () => {
    useIotSimulatorStore.setState({ running: false })
    renderHook(() => useIotSimulatorRunner())
    const before = readingCount()
    await advance(6000)
    expect(readingCount()).toBe(before)
    act(() => useIotSimulatorStore.getState().setRunning(true))
    await advance(3000)
    expect(readingCount()).toBeGreaterThan(before)
  })

  it('does not run for roles without IoT access or after logout', async () => {
    useSession.setState({ user: demoUser('attendee') })
    renderHook(() => useIotSimulatorRunner())
    const before = readingCount()
    await advance(6000)
    expect(readingCount()).toBe(before)
    act(() => useSession.setState({ user: demoUser('staff') }))
    await advance(3000)
    const running = readingCount()
    expect(running).toBeGreaterThan(before)
    act(() => useSession.setState({ user: null }))
    await advance(6000)
    expect(readingCount()).toBe(running)
  })

  it('does not run for an event without zones or devices', async () => {
    vi.useRealTimers()
    const event = await api.events.create({ name: 'Trống', venue: 'HN', startAt: '2031-01-01T01:00:00.000Z', endAt: '2031-01-01T09:00:00.000Z', capacity: 10 })
    vi.useFakeTimers()
    useSession.setState({ eventId: event.id })
    renderHook(() => useIotSimulatorRunner())
    const before = readingCount()
    await advance(6000)
    expect(readingCount()).toBe(before)
  })

  it('switching event mid-run stops the old ticker and keeps ingesting for the new event at the same rate', async () => {
    const e2Zones = seedSecondEventIot()
    const ingest = vi.spyOn(api.iot, 'ingestReadings')
    renderHook(() => useIotSimulatorRunner())
    await advance(3000)
    expect(ingest).toHaveBeenCalledTimes(1)
    act(() => useSession.getState().setEvent('e2'))
    ingest.mockClear()
    await advance(6000)
    expect(ingest).toHaveBeenCalledTimes(2)
    for (const [readings] of ingest.mock.calls) {
      expect(readings.length).toBeGreaterThan(0)
      expect(readings.every((r) => e2Zones.has(r.zoneId))).toBe(true)
    }
  })

  it('mounted inside StrictMode, ingests a single batch per 3000 ms', async () => {
    const ingest = vi.spyOn(api.iot, 'ingestReadings')
    renderHook(() => useIotSimulatorRunner(), { wrapper: StrictMode })
    await advance(3000)
    expect(ingest).toHaveBeenCalledTimes(1)
    await advance(3000)
    expect(ingest).toHaveBeenCalledTimes(2)
  })

  it('logs and toasts when the zones/devices cannot be loaded', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const toastError = vi.spyOn(toast, 'error')
    vi.spyOn(api.iot, 'zones').mockRejectedValue(new Error('mất kết nối'))
    const ingest = vi.spyOn(api.iot, 'ingestReadings')
    renderHook(() => useIotSimulatorRunner())
    await advance(3000)
    expect(error).toHaveBeenCalledWith(expect.stringContaining('[IoT simulator]'), expect.any(Error))
    expect(toastError).toHaveBeenCalledTimes(1)
    expect(ingest).not.toHaveBeenCalled()
  })

  it('logs a failed ingest instead of swallowing it', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(api.iot, 'ingestReadings').mockRejectedValue(new Error('đầy bộ nhớ'))
    renderHook(() => useIotSimulatorRunner())
    await advance(3000)
    expect(error).toHaveBeenCalledWith(expect.stringContaining('[IoT simulator]'), expect.any(Error))
  })
})
