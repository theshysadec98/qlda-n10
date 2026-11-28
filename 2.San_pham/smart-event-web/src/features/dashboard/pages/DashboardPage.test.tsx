import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import type { User } from '@/domain'
import { budgetSummary } from '@/lib/domain/budget'
import { formatVnd } from '@/lib/domain/format'
import { demoUser } from '@/test/fixtures'
import { renderWithProviders } from '@/test/render'
import { DashboardPage } from './DashboardPage'

const EVENT = { eventId: 'e1' }

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

/** The StatCard whose label is `label`. */
async function stat(label: string): Promise<HTMLElement> {
  const card = (await screen.findByText(label)).closest('[data-slot="card"]')
  if (!(card instanceof HTMLElement)) throw new Error(`No stat card "${label}"`)
  return card
}

describe('DashboardPage – organizer', () => {
  it('shows KPIs computed from the seeded event', async () => {
    const [tickets, orders, checkins, items, incomes] = await Promise.all([
      api.tickets.list(EVENT), api.orders.list(EVENT), api.checkins.list(EVENT), api.budget.list(EVENT), api.budget.incomes(EVENT),
    ])
    const sold = tickets.filter((t) => t.status !== 'cancelled').length
    const revenue = orders.filter((o) => o.status === 'paid').reduce((s, o) => s + o.total, 0)
    const pct = Math.round((checkins.length / sold) * 100)

    renderWithProviders(<DashboardPage />, { user: demoUser('organizer') })

    expect(within(await stat('Vé đã bán')).getByText(String(sold))).toBeInTheDocument()
    expect(within(await stat('Doanh thu')).getByText(formatVnd(revenue))).toBeInTheDocument()
    const checkin = await stat('Đã check-in')
    expect(within(checkin).getByText(`${checkins.length}/${sold}`)).toBeInTheDocument()
    expect(within(checkin).getByText(new RegExp(`^${pct}% số vé`))).toBeInTheDocument()
    const used = Math.round(budgetSummary(items, incomes).usedPct)
    expect(within(await stat('Ngân sách đã dùng')).getByText(`${used}%`)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Biểu đồ đăng ký 14 ngày/ })).toBeInTheDocument()
    expect(screen.getByText('Cảnh báo khu vực')).toBeInTheDocument()
    expect(screen.getByText('Công việc sắp đến hạn')).toBeInTheDocument()
  })

  it('lists open plan tasks soonest first and never done ones', async () => {
    const tasks = await api.tasks.list(EVENT)
    const expected = tasks
      .filter((t) => t.status !== 'done')
      .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))
      .slice(0, 5)
      .map((t) => t.title)
    renderWithProviders(<DashboardPage />, { user: demoUser('organizer') })
    await screen.findByText(expected[0] ?? '')
    const section = screen.getByText('Công việc sắp đến hạn').closest('[data-slot="card"]') as HTMLElement
    expect(within(section).getAllByRole('listitem').map((li) => li.textContent)).toEqual(
      expected.map((title) => expect.stringContaining(title)),
    )
  })

  it('refreshes the check-in count when a guest is checked in', async () => {
    const [tickets, checkins] = await Promise.all([api.tickets.list({ ...EVENT, status: 'valid' }), api.checkins.list(EVENT)])
    const ticket = tickets[0]
    if (!ticket) throw new Error('Seed has no valid ticket')
    renderWithProviders(<DashboardPage />, { user: demoUser('organizer') })
    const card = await stat('Đã check-in')
    const before = within(card).getByText(/^\d+\/\d+$/).textContent

    const result = await api.checkins.checkIn({ code: ticket.code, eventId: 'e1', method: 'manual', gate: 'Cổng 1', staffId: 'st-e1-01' })
    expect(result.ok).toBe(true)

    await waitFor(() => expect(within(card).getByText(/^\d+\/\d+$/).textContent).not.toBe(before))
    expect(within(card).getByText(new RegExp(`^${checkins.length + 1}/`))).toBeInTheDocument()
  })

  it('shows EmptyStates, not NaN, for an event without data', async () => {
    renderWithProviders(<DashboardPage />, { user: demoUser('organizer'), eventId: 'e-new' })
    expect(await screen.findByText('Chưa có đăng ký')).toBeInTheDocument()
    expect(screen.getByText('Không có cảnh báo')).toBeInTheDocument()
    expect(screen.getByText('Không còn công việc')).toBeInTheDocument()
    expect(within(await stat('Đã check-in')).getByText('0/0')).toBeInTheDocument()
    expect(within(await stat('Ngân sách đã dùng')).getByText('0%')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/)
  })

  it('offers a retry when loading fails', async () => {
    const failing = vi.spyOn(api.tickets, 'list').mockRejectedValueOnce(new Error('Máy chủ không phản hồi'))
    renderWithProviders(<DashboardPage />, { user: demoUser('organizer') })
    expect(await screen.findByText('Máy chủ không phản hồi')).toBeInTheDocument()
    failing.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: /Thử lại/ }))
    expect(await screen.findByText('Vé đã bán')).toBeInTheDocument()
  })
})

describe('DashboardPage – other roles', () => {
  it('staff: shows today\'s shifts and a big link to check-in', async () => {
    renderWithProviders(<DashboardPage />, { user: demoUser('staff') })
    expect(await screen.findByRole('link', { name: /Mở màn hình check-in/ })).toHaveAttribute('href', '/checkin')
    expect(await screen.findByText('Ca làm hôm nay')).toBeInTheDocument()
    expect(await screen.findAllByText(/^\d{2}:\d{2} – \d{2}:\d{2}$/)).not.toHaveLength(0)
  })

  it('attendee: shows the demo ticket, schedule and simulated AI recommendations', async () => {
    renderWithProviders(<DashboardPage />, { user: demoUser('attendee') })
    expect(await screen.findByText('VTS-DEMO-01')).toBeInTheDocument()
    expect(screen.getByText('Phiên sắp tới trong lịch của tôi')).toBeInTheDocument()
    const ai = screen.getByText('Gợi ý dành cho bạn').closest('[data-slot="card"]') as HTMLElement
    expect(within(ai).getByText('Mô phỏng')).toBeInTheDocument()
  })

  it('sponsor: shows booth visits and benefits done/total', async () => {
    const user = demoUser('sponsor')
    const [visits, benefits] = await Promise.all([
      api.sponsors.boothVisits({ sponsorId: user.sponsorId }),
      api.sponsors.benefits({ sponsorId: user.sponsorId }),
    ])
    renderWithProviders(<DashboardPage />, { user })
    expect(within(await stat('Lượt ghé gian hàng')).getByText(String(visits.length))).toBeInTheDocument()
    expect(within(await stat('Quyền lợi đã thực hiện')).getByText(`${benefits.filter((b) => b.done).length}/${benefits.length}`)).toBeInTheDocument()
  })

  it('vendor: lists own contracts only and the nearest delivery', async () => {
    const user = demoUser('vendor')
    const [mine, all] = await Promise.all([api.vendors.contracts({ ...EVENT, vendorId: user.vendorId }), api.vendors.contracts(EVENT)])
    const ownTitles = new Set(mine.map((c) => c.title))
    const others = all.filter((c) => c.vendorId !== user.vendorId && !ownTitles.has(c.title))
    expect(others).not.toHaveLength(0)
    renderWithProviders(<DashboardPage />, { user })
    expect(await screen.findByText('Hợp đồng của tôi')).toBeInTheDocument()
    for (const contract of mine) expect(await screen.findByText(contract.title)).toBeInTheDocument()
    for (const contract of others) expect(screen.queryByText(contract.title)).not.toBeInTheDocument()
    expect(screen.getByText('Lần giao gần nhất')).toBeInTheDocument()
  })

  it('admin: counts devices by status and lists audit logs', async () => {
    const devices = await api.iot.list(EVENT)
    const online = devices.filter((d) => d.status === 'online').length
    renderWithProviders(<DashboardPage />, { user: demoUser('admin') })
    expect(within(await stat('Thiết bị trực tuyến')).getByText(String(online))).toBeInTheDocument()
    expect(await screen.findByText(/Đăng nhập hệ thống/)).toBeInTheDocument()
  })

  describe.each<{ role: string; user: User; eventId: string; empty: string[]; setup?: () => void }>([
    { role: 'staff', user: { ...demoUser('staff'), staffId: 'st-none' }, eventId: 'e1', empty: ['Hôm nay không có ca làm'] },
    { role: 'attendee', user: demoUser('attendee'), eventId: 'e-none', empty: ['Bạn chưa có vé', 'Lịch cá nhân trống'] },
    { role: 'sponsor', user: { ...demoUser('sponsor'), sponsorId: 'sp-none' }, eventId: 'e1', empty: ['Chưa có quyền lợi'] },
    { role: 'vendor', user: demoUser('vendor'), eventId: 'e-none', empty: ['Chưa có hợp đồng', 'Không có lần giao nào'] },
    {
      role: 'admin',
      user: demoUser('admin'),
      eventId: 'e-none',
      empty: ['Chưa có nhật ký'],
      setup: () => void vi.spyOn(api.audit, 'list').mockResolvedValue([]),
    },
  ])('$role with no data', ({ user, eventId, empty, setup }) => {
    afterEach(() => vi.restoreAllMocks())

    it('shows its EmptyStates and no NaN', async () => {
      setup?.()
      renderWithProviders(<DashboardPage />, { user, eventId })
      for (const title of empty) expect(await screen.findByText(title)).toBeInTheDocument()
      expect(document.body.textContent).not.toMatch(/NaN|Infinity/)
    })
  })

  it('role without a linked profile gets an EmptyState instead of a crash', async () => {
    renderWithProviders(<DashboardPage />, { user: { ...demoUser('staff'), staffId: undefined } })
    expect(await screen.findByText('Tài khoản chưa liên kết hồ sơ')).toBeInTheDocument()
  })
})
