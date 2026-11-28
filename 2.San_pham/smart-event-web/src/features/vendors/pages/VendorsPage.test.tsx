import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import type { VendorContract, VendorDelivery } from '@/domain'
import { formatVnd } from '@/lib/domain/format'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { CATEGORY_LABEL, CONTRACT_STATUS, DELIVERY_STATUS } from '../lib'

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

afterEach(() => {
  vi.restoreAllMocks()
})

const at = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00`).toISOString()

describe('organizer', () => {
  it('Danh bạ: shows category label, rating stars and the contract count in the current event', async () => {
    const [vendors, contracts] = await Promise.all([api.vendors.list({}), api.vendors.contracts({ eventId: 'e1' })])
    renderApp({ route: '/vendors', user: demoUser('organizer') })
    const vendor = vendors[0]!
    const row = (await screen.findByRole('cell', { name: vendor.name })).closest('tr') as HTMLElement
    expect(within(row).getByText(CATEGORY_LABEL[vendor.category])).toBeInTheDocument()
    expect(within(row).getByRole('img', { name: `${vendor.rating.toFixed(1)} trên 5 sao` })).toBeInTheDocument()
    expect(within(row).getByText(String(contracts.filter((c) => c.vendorId === vendor.id).length))).toBeInTheDocument()
  })

  it('Hợp đồng: shows value, paid amount, progress and Vietnamese status', async () => {
    const contracts = await api.vendors.contracts({ eventId: 'e1' })
    const contract = contracts.find((c) => c.status === 'delivering') as VendorContract
    renderApp({ route: '/vendors', user: demoUser('organizer') })
    await userEvent.setup().click(await screen.findByRole('tab', { name: 'Hợp đồng' }))
    const row = (await screen.findByRole('cell', { name: contract.title })).closest('tr') as HTMLElement
    expect(within(row).getByText(formatVnd(contract.value))).toBeInTheDocument()
    expect(within(row).getByText(formatVnd(contract.paid))).toBeInTheDocument()
    expect(within(row).getByRole('progressbar')).toBeInTheDocument()
    expect(within(row).getByText(CONTRACT_STATUS.delivering.label)).toBeInTheDocument()
  })

  it('Giao hàng: lists deliveries grouped by date and lets the organizer advance one', async () => {
    renderApp({ route: '/vendors', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: 'Giao hàng' }))
    const list = await screen.findByRole('list', { name: 'Lịch giao hàng' })
    expect(within(list).getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(0)
    const scheduled = (await api.vendors.deliveries({ eventId: 'e1' })).find((d) => d.status === 'scheduled') as VendorDelivery
    await user.click(within(list).getByRole('button', { name: new RegExp(`^Cập nhật trạng thái ${scheduled.item}:`) }))
    await waitFor(async () => {
      const updated = (await api.vendors.deliveries({ eventId: 'e1' })).find((d) => d.id === scheduled.id)
      expect(updated?.status).toBe('in_transit')
    })
  })

  it('shows empty states for an event without contracts', async () => {
    const event = await api.events.create({ name: 'Sự kiện mới', venue: 'HN', startAt: at('2031-06-10', '08:00'), endAt: at('2031-06-10', '17:00'), capacity: 50 })
    renderApp({ route: '/vendors', user: demoUser('organizer'), eventId: event.id })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: 'Hợp đồng' }))
    expect(await screen.findByText('Chưa có hợp đồng')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Giao hàng' }))
    expect(await screen.findByText('Chưa có lịch giao hàng')).toBeInTheDocument()
  })
})

describe('vendor portal', () => {
  it('shows only the contracts and deliveries of the signed-in vendor', async () => {
    const me = demoUser('vendor')
    const all = await api.vendors.contracts({ eventId: 'e1' })
    const mine = all.filter((c) => c.vendorId === me.vendorId)
    const other = all.find((c) => c.vendorId !== me.vendorId) as VendorContract
    expect(mine.length).toBeGreaterThan(0)
    renderApp({ route: '/vendors', user: me })
    const list = await screen.findByRole('list', { name: 'Hợp đồng của tôi' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(mine.length)
    for (const c of mine) expect(within(list).getByText(c.title)).toBeInTheDocument()
    expect(screen.queryByText(other.title)).not.toBeInTheDocument()
    const otherItems = (await api.vendors.deliveries({ eventId: 'e1', vendorId: other.vendorId })).map((d) => d.item)
    for (const item of otherItems) expect(screen.queryByText(item)).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Danh bạ' })).not.toBeInTheDocument()
  })

  it('advancing a delivery updates its badge, offers only the next state and ends at installed', async () => {
    const me = demoUser('vendor')
    const deliveries = await api.vendors.deliveries({ eventId: 'e1', vendorId: me.vendorId })
    const target = deliveries.find((d) => d.status === 'in_transit') as VendorDelivery
    renderApp({ route: '/vendors', user: me })
    const user = userEvent.setup()
    const button = () => screen.getByRole('button', { name: new RegExp(`^Cập nhật trạng thái ${target.item}:`) })
    const row = () => button().closest('li') as HTMLElement

    expect(await screen.findByText(target.item)).toBeInTheDocument()
    expect(within(row()).getByText(DELIVERY_STATUS.in_transit.label)).toBeInTheDocument()
    expect(button()).toHaveAccessibleName(`Cập nhật trạng thái ${target.item}: chuyển sang ${DELIVERY_STATUS.delivered.label}`)

    await user.click(button())
    await waitFor(() => expect(within(row()).getByText(DELIVERY_STATUS.delivered.label)).toBeInTheDocument())
    expect(within(row()).queryByText(DELIVERY_STATUS.in_transit.label)).not.toBeInTheDocument()
    expect(button()).toHaveAccessibleName(`Cập nhật trạng thái ${target.item}: chuyển sang ${DELIVERY_STATUS.installed.label}`)

    await user.click(button())
    await waitFor(() => expect(screen.queryByRole('button', { name: new RegExp(`^Cập nhật trạng thái ${target.item}:`) })).not.toBeInTheDocument())
    expect(screen.getByText(DELIVERY_STATUS.installed.label, { selector: '[data-slot="badge"]' })).toBeInTheDocument()
    expect((await api.vendors.deliveries({ eventId: 'e1', vendorId: me.vendorId })).find((d) => d.id === target.id)?.status).toBe('installed')
  })

  it('shows an empty state for a vendor without contracts in the event', async () => {
    renderApp({ route: '/vendors', user: demoUser('vendor'), eventId: 'e2' })
    expect(await screen.findByText('Bạn chưa có hợp đồng nào')).toBeInTheDocument()
  })
})
