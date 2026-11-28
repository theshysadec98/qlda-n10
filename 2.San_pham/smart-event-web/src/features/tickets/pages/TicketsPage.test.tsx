import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { formatVnd } from '@/lib/domain/format'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

afterEach(() => {
  vi.restoreAllMocks()
})

const EVENT = { eventId: 'e1' }
const STD = 'tt-e1-std'

/** Text of the "Tổng cộng" value in the order summary. */
const totalText = (summary: HTMLElement): string | null => within(summary).getByText('Tổng cộng').nextElementSibling?.textContent ?? null

describe('tickets – organizer', () => {
  it('lists ticket types with price, quota and a sold/quota progress bar', async () => {
    const types = await api.tickets.ticketTypes(EVENT)
    renderApp({ route: '/tickets', user: demoUser('organizer') })
    const table = await screen.findByRole('table')
    const std = types.find((t) => t.id === STD)!
    const row = within(table).getByText(std.name).closest('tr') as HTMLElement
    expect(within(row).getByText(formatVnd(std.price))).toBeInTheDocument()
    expect(within(row).getByText(String(std.quota))).toBeInTheDocument()
    expect(within(row).getByText(new RegExp(`^${std.sold}/${std.quota} `))).toBeInTheDocument()
    expect(within(row).getByRole('progressbar', { name: `Đã bán ${std.name}` })).toHaveAttribute('aria-valuenow', String(Math.round((std.sold / std.quota) * 100)))
  })

  it('shows discount codes and orders on their tabs', async () => {
    const [codes, orders, attendees] = await Promise.all([api.tickets.discountCodes(EVENT), api.orders.list(EVENT), api.attendees.list(EVENT)])
    const tech = codes.find((c) => c.code === 'TECH20')!
    renderApp({ route: '/tickets', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: 'Mã giảm giá' }))
    const codeRow = (await screen.findByText('TECH20')).closest('tr') as HTMLElement
    expect(within(codeRow).getByText('20%')).toBeInTheDocument()
    expect(within(codeRow).getByText(`${tech.used}/${tech.usageLimit}`)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Đơn hàng' }))
    const demoOrder = orders.find((o) => o.id === 'ord-demo')!
    await user.type(await screen.findByLabelText('Tìm đơn hàng…'), 'ord-demo')
    const orderRow = (await screen.findByText('ord-demo')).closest('tr') as HTMLElement
    expect(within(orderRow).getByText(attendees.find((a) => a.id === demoOrder.attendeeId)!.fullName)).toBeInTheDocument()
    expect(within(orderRow).getByText(formatVnd(demoOrder.total))).toBeInTheDocument()
    expect(within(orderRow).getByText('Đã thanh toán')).toBeInTheDocument()
  })

  it('opens the tab named in ?tab=', async () => {
    renderApp({ route: '/tickets?tab=codes', user: demoUser('organizer') })
    expect(await screen.findByRole('tab', { name: 'Mã giảm giá', selected: true })).toBeInTheDocument()
  })

  it('shows EmptyStates without types, codes or orders', async () => {
    vi.spyOn(api.tickets, 'ticketTypes').mockResolvedValue([])
    vi.spyOn(api.tickets, 'discountCodes').mockResolvedValue([])
    vi.spyOn(api.orders, 'list').mockResolvedValue([])
    renderApp({ route: '/tickets', user: demoUser('organizer') })
    const user = userEvent.setup()
    expect(await screen.findByText('Chưa có loại vé')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Mã giảm giá' }))
    expect(await screen.findByText('Chưa có mã giảm giá')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Đơn hàng' }))
    expect(await screen.findByText('Chưa có đơn hàng')).toBeInTheDocument()
  })
})

describe('tickets – attendee', () => {
  it('buys a ticket with TECH20: total drops 20% and the new ticket shows up in "Vé của tôi"', async () => {
    const std = (await api.tickets.ticketTypes(EVENT)).find((t) => t.id === STD)!
    const before = await api.tickets.list({ ...EVENT, attendeeId: 'att-demo' })
    const expectedTotal = Math.round(std.price * 0.8)
    renderApp({ route: '/tickets', user: demoUser('attendee') })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: `Tăng số lượng ${std.name}` }))
    const summary = screen.getByRole('group', { name: 'Tóm tắt đơn hàng' })
    expect(within(summary).getByText(/^Tạm tính/).nextElementSibling).toHaveTextContent(formatVnd(std.price))
    expect(totalText(summary)).toBe(formatVnd(std.price))
    await user.type(screen.getByLabelText('Mã giảm giá'), 'tech20')
    expect(totalText(summary)).toBe(formatVnd(expectedTotal))
    expect(within(summary).getByText(`-${formatVnd(std.price - expectedTotal)}`)).toBeInTheDocument()
    expect(screen.getByText('Mô phỏng')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Thanh toán (mô phỏng)' }))

    expect(await screen.findByRole('tab', { name: /Vé của tôi/, selected: true })).toBeInTheDocument()
    const after = await api.tickets.list({ ...EVENT, attendeeId: 'att-demo' })
    expect(after).toHaveLength(before.length + 1)
    const fresh = after.find((t) => !before.some((b) => b.id === t.id))!
    const order = await api.orders.get(fresh.orderId)
    expect(order).toMatchObject({ total: expectedTotal, discountCode: 'TECH20', status: 'paid' })
    expect((await api.tickets.discountCodes(EVENT)).find((c) => c.code === 'TECH20')!.used).toBeGreaterThan(0)

    const cards = await screen.findAllByTestId('ticket-card')
    expect(cards).toHaveLength(after.length)
    const card = cards.find((c) => within(c).queryByText(fresh.code))!
    expect(within(card).getByRole('img', { name: `Mã QR của vé ${fresh.code}` })).toBeInTheDocument()
    expect(within(card).getByText(std.name)).toBeInTheDocument()
    expect(within(card).getByText('Hợp lệ')).toBeInTheDocument()
  })

  it('shows the seeded ticket in "Vé của tôi" with a QR that fits a phone screen', async () => {
    renderApp({ route: '/tickets?tab=mine', user: demoUser('attendee') })
    const card = (await screen.findByText('VTS-DEMO-01')).closest('[data-testid="ticket-card"]') as HTMLElement
    const qr = within(card).getByRole('img', { name: 'Mã QR của vé VTS-DEMO-01' })
    expect(qr.getAttribute('class')).toMatch(/w-full/)
    expect(qr.getAttribute('class')).toMatch(/max-w-/)
    expect(within(card).getByText('Hợp lệ')).toBeInTheDocument()
  })

  it('flags an unknown discount code inline and blocks payment', async () => {
    renderApp({ route: '/tickets', user: demoUser('attendee') })
    const user = userEvent.setup()
    await user.click((await screen.findAllByRole('button', { name: /^Tăng số lượng/ }))[0]!)
    await user.type(screen.getByLabelText('Mã giảm giá'), 'SAIMA')
    expect(screen.getByRole('alert')).toHaveTextContent('Mã giảm giá không hợp lệ')
    expect(screen.getByRole('button', { name: 'Thanh toán (mô phỏng)' })).toBeDisabled()
  })

  it('does not let a sold-out or closed ticket type be selected', async () => {
    const [first, second] = await api.tickets.ticketTypes(EVENT)
    vi.spyOn(api.tickets, 'ticketTypes').mockResolvedValue([
      { ...first!, sold: first!.quota },
      { ...second!, salesEnd: '2020-01-01T00:00:00.000Z' },
    ])
    renderApp({ route: '/tickets', user: demoUser('attendee') })
    expect(await screen.findByText(/Hết vé/)).toBeInTheDocument()
    expect(screen.getByText(/Đã đóng bán/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Tăng số lượng ${first!.name}` })).toBeDisabled()
    expect(screen.getByRole('button', { name: `Tăng số lượng ${second!.name}` })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Thanh toán (mô phỏng)' })).toBeDisabled()
  })

  it('shows an API failure such as "Hết vé" inline and stays on the buy tab', async () => {
    vi.spyOn(api.orders, 'purchase').mockRejectedValue(new Error('Hết vé'))
    renderApp({ route: '/tickets', user: demoUser('attendee') })
    const user = userEvent.setup()
    await user.click((await screen.findAllByRole('button', { name: /^Tăng số lượng/ }))[0]!)
    await user.click(screen.getByRole('button', { name: 'Thanh toán (mô phỏng)' }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Hết vé'))
    expect(screen.getByRole('tab', { name: 'Mua vé', selected: true })).toBeInTheDocument()
  })

  it('shows an EmptyState for an attendee without tickets', async () => {
    vi.spyOn(api.tickets, 'list').mockResolvedValue([])
    renderApp({ route: '/tickets?tab=mine', user: demoUser('attendee') })
    expect(await screen.findByText('Bạn chưa có vé nào')).toBeInTheDocument()
  })

  it('shows an EmptyState when the event sells no tickets', async () => {
    vi.spyOn(api.tickets, 'ticketTypes').mockResolvedValue([])
    renderApp({ route: '/tickets', user: demoUser('attendee') })
    expect(await screen.findByText('Chưa mở bán vé')).toBeInTheDocument()
  })
})
