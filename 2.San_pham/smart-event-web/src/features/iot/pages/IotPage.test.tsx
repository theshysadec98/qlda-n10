import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { getDb } from '@/api/mock/store'
import type { Zone } from '@/domain'
import { latestPeopleByZone } from '@/lib/domain/iot'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { useIotSimulatorStore } from '../simulatorStore'

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
  useIotSimulatorStore.setState({ running: true })
})

afterEach(() => {
  vi.useRealTimers()
})

const zoneTile = (name: string) => screen.findByRole('group', { name })
const peopleText = (tile: HTMLElement) => within(tile).getByTestId('zone-people').textContent

describe('IoT page', () => {
  it('draws every zone with its latest people count, and updates it on the next simulator tick', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const zones = await api.iot.zones({ eventId: 'e1' })
    const hall = zones.find((z) => z.name.startsWith('Sảnh')) as Zone
    renderApp({ route: '/iot', user: demoUser('organizer') })
    for (const z of zones) expect(await zoneTile(z.name)).toBeInTheDocument()
    const tile = await zoneTile(hall.name)
    const before = peopleText(tile)
    expect(before).toBe(`${latestPeopleByZone(getDb().readings).get(hall.id)}/${hall.capacity}`)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3010)
    })
    await waitFor(() => expect(peopleText(tile)).not.toBe(before))
    expect(peopleText(tile)).toBe(`${latestPeopleByZone(getDb().readings).get(hall.id)}/${hall.capacity}`)
  })

  it('marks a zone at 90% or more as "Quá tải" and lists it in the alerts', async () => {
    const zone = (await api.iot.zones({ eventId: 'e1' }))[3] as Zone
    const at = new Date(Date.now() + 3_600_000).toISOString()
    await api.iot.ingestReadings([{ deviceId: 'dev-e1-10', zoneId: zone.id, at, people: Math.ceil(zone.capacity * 0.9) }])
    renderApp({ route: '/iot', user: demoUser('admin') })
    const tile = await zoneTile(zone.name)
    expect(within(tile).getByText('Quá tải')).toBeInTheDocument()
    expect(within(tile).getByText('90%')).toBeInTheDocument()
    const alerts = screen.getByRole('list', { name: 'Cảnh báo' })
    expect(within(alerts).getByText(`${zone.name} quá tải`)).toBeInTheDocument()
  })

  it('shows the device table with Vietnamese kind and status labels', async () => {
    const devices = await api.iot.list({ eventId: 'e1' })
    renderApp({ route: '/iot', user: demoUser('organizer') })
    const offline = devices.find((d) => d.status === 'offline')
    expect(offline).toBeDefined()
    const row = (await screen.findByRole('cell', { name: offline?.id })).closest('tr') as HTMLElement
    expect(within(row).getByText('Mất kết nối')).toBeInTheDocument()
    expect(within(row).getByText('Beacon')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Cảnh báo' })).getByText(`Thiết bị ${offline?.id} mất kết nối`)).toBeInTheDocument()
  })

  it('lets managers pause and resume the simulator; staff only view', async () => {
    const { unmount } = renderApp({ route: '/iot', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Tạm dừng mô phỏng' }))
    expect(useIotSimulatorStore.getState().running).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(useIotSimulatorStore.getState().running).toBe(true)
    unmount()

    renderApp({ route: '/iot', user: demoUser('staff') })
    expect(await screen.findByRole('heading', { name: 'IoT & Thiết bị' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tạm dừng mô phỏng' })).not.toBeInTheDocument()
  })

  it('shows an empty state for an event without zones', async () => {
    const event = await api.events.create({ name: 'Sự kiện mới', venue: 'HN', startAt: '2031-06-10T01:00:00.000Z', endAt: '2031-06-10T09:00:00.000Z', capacity: 50 })
    renderApp({ route: '/iot', user: demoUser('organizer'), eventId: event.id })
    expect(await screen.findByText('Chưa có sơ đồ khu vực')).toBeInTheDocument()
  })
})
