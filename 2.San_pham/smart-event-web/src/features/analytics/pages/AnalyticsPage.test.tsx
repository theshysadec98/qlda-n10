import { cloneElement, type ReactElement } from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { formatVnd } from '@/lib/domain/format'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { SAMPLE_QUESTIONS } from '../components/ChatAssistant'
import { funnelSteps } from '../lib'

// jsdom has no layout, so ResponsiveContainer would measure 0x0 and warn; give the chart a fixed size.
vi.mock('recharts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('recharts')>()),
  ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) => cloneElement(children, { width: 600, height: 256 }),
}))

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('organizer', () => {
  it('shows every section, with the funnel computed from the real data', async () => {
    const [attendees, orders, tickets, checkins, feedback] = await Promise.all([
      api.attendees.list({ eventId: 'e1' }), api.orders.list({ eventId: 'e1' }), api.tickets.list({ eventId: 'e1' }),
      api.checkins.list({ eventId: 'e1' }), api.feedback.list({ eventId: 'e1' }),
    ])
    const steps = funnelSteps({ attendees, orders, tickets, checkins, feedback })
    renderApp({ route: '/analytics', user: demoUser('organizer') })
    for (const title of ['Đăng ký theo ngày', 'Phễu người tham dự', 'Doanh thu vé theo loại vé', 'Check-in theo giờ', 'AI dự báo lượng khách', 'AI gợi ý phân bổ nhân sự', 'Trợ lý AI']) {
      expect(await screen.findByText(title)).toBeInTheDocument()
    }
    const list = await screen.findByRole('list', { name: 'Các bước của phễu' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(4)
    steps.forEach((step, i) => {
      expect(items[i]).toHaveTextContent(`${step.label}${step.count} người · ${step.conversion}%`)
    })
    expect(screen.getAllByText('Mô phỏng').length).toBeGreaterThanOrEqual(3)
  })

  it('answers "doanh thu" in the chat with the VND-formatted revenue', async () => {
    const incomes = await api.budget.incomes({ eventId: 'e1' })
    const by = (source: string) => incomes.filter((i) => i.source === source).reduce((sum, i) => sum + i.amount, 0)
    const total = incomes.reduce((sum, i) => sum + i.amount, 0)
    renderApp({ route: '/analytics', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Câu hỏi cho trợ lý AI'), 'doanh thu{Enter}')
    const log = screen.getByRole('log', { name: 'Cuộc trò chuyện với trợ lý AI' })
    const answer = await within(log).findByText(/Tổng thu hiện tại/)
    expect(answer).toHaveTextContent(formatVnd(total))
    expect(answer).toHaveTextContent(`vé: ${formatVnd(by('ticket'))}, tài trợ: ${formatVnd(by('sponsor'))}`)
    expect(within(log).getByText('doanh thu')).toBeInTheDocument()
  })

  it('a sample question chip sends that question', async () => {
    const spy = vi.spyOn(api.ai, 'chat')
    renderApp({ route: '/analytics', user: demoUser('organizer') })
    const user = userEvent.setup()
    const chip = SAMPLE_QUESTIONS[0]
    await user.click(await screen.findByRole('button', { name: chip }))
    expect(spy).toHaveBeenCalledWith('e1', chip)
    const log = screen.getByRole('log', { name: 'Cuộc trò chuyện với trợ lý AI' })
    expect(await within(log).findByText(/Đã check-in \d+\/\d+ vé/)).toBeInTheDocument()
    expect(within(log).getAllByText(chip)).toHaveLength(1)
  })

  it('lists staffing suggestions with zone name, current and suggested staff', async () => {
    const zone = (await api.iot.zones({ eventId: 'e1' }))[0]!
    vi.spyOn(api.ai, 'suggestStaffing').mockResolvedValue([{ zoneId: zone.id, current: 2, suggested: 5, reason: 'Mật độ cao' }])
    renderApp({ route: '/analytics', user: demoUser('organizer') })
    const list = await screen.findByRole('list', { name: 'Gợi ý nhân sự' })
    expect(within(list).getByText(zone.name)).toBeInTheDocument()
    expect(list).toHaveTextContent('Hiện có 2 → đề xuất 5 nhân sự')
    expect(within(list).getByText('Mật độ cao')).toBeInTheDocument()
  })

  it('shows "Nhân sự đang đủ" when no zone needs more staff', async () => {
    vi.spyOn(api.ai, 'suggestStaffing').mockResolvedValue([])
    renderApp({ route: '/analytics', user: demoUser('organizer') })
    expect(await screen.findByText('Nhân sự đang đủ')).toBeInTheDocument()
  })

  it('shows empty states and no NaN for an event without data', async () => {
    vi.spyOn(api.attendees, 'list').mockResolvedValue([])
    vi.spyOn(api.tickets, 'list').mockResolvedValue([])
    vi.spyOn(api.orders, 'list').mockResolvedValue([])
    vi.spyOn(api.checkins, 'list').mockResolvedValue([])
    vi.spyOn(api.feedback, 'list').mockResolvedValue([])
    vi.spyOn(api.ai, 'forecastAttendance').mockResolvedValue([])
    renderApp({ route: '/analytics', user: demoUser('organizer') })
    for (const title of ['Chưa có đăng ký', 'Chưa có dữ liệu phễu', 'Chưa có doanh thu', 'Chưa có lượt check-in', 'Chưa đủ dữ liệu để dự báo']) {
      expect(await screen.findByText(title)).toBeInTheDocument()
    }
    await waitFor(() => expect(document.body.textContent).not.toMatch(/NaN|Infinity/))
  })
})

describe('sponsor', () => {
  it('sees only its booth section', async () => {
    renderApp({ route: '/analytics', user: demoUser('sponsor') })
    expect(await screen.findByRole('region', { name: 'Gian hàng của tôi' })).toBeInTheDocument()
    expect(screen.getByText('Tổng lượt ghé gian hàng')).toBeInTheDocument()
    expect(screen.queryByText('Phễu người tham dự')).not.toBeInTheDocument()
    expect(screen.queryByText('Trợ lý AI')).not.toBeInTheDocument()
    expect(screen.queryByText('Doanh thu vé theo loại vé')).not.toBeInTheDocument()
  })
})
