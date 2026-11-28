import { cloneElement, type ReactElement } from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { computeNps } from '@/lib/domain/feedback'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'

// jsdom has no layout, so ResponsiveContainer would measure 0x0 and warn; give the chart a fixed size.
vi.mock('recharts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('recharts')>()),
  ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) => cloneElement(children, { width: 600, height: 256 }),
}))

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

const overall = (): HTMLElement => screen.getByRole('radiogroup', { name: 'Đánh giá chung' })
const totalOf = (): HTMLElement => screen.getByText('Tổng phản hồi').closest('div')!.parentElement!

describe('attendee survey', () => {
  it('shows an error when NPS is missing and sends nothing', async () => {
    const before = (await api.feedback.list({ eventId: 'e1' })).length
    renderApp({ route: '/feedback', user: demoUser('attendee') })
    const user = userEvent.setup()
    await screen.findByRole('radiogroup', { name: 'Điểm NPS' })
    await user.click(within(overall()).getByRole('radio', { name: '4 sao' }))
    await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }))
    expect(await screen.findByText('Vui lòng chọn điểm NPS')).toBeInTheDocument()
    expect((await api.feedback.list({ eventId: 'e1' })).length).toBe(before)
  })

  it('offers 11 NPS radios that work with the keyboard and lists only scheduled sessions', async () => {
    const attendee = await api.attendees.get('att-demo')
    const sessions = (await api.program.list({ eventId: 'e1' })).filter((s) => attendee.scheduleSessionIds.includes(s.id))
    renderApp({ route: '/feedback', user: demoUser('attendee') })
    const nps = within(await screen.findByRole('radiogroup', { name: 'Điểm NPS' }))
    expect(nps.getAllByRole('radio')).toHaveLength(11)
    nps.getByRole('radio', { name: '0' }).focus()
    const user = userEvent.setup()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(nps.getByRole('radio', { name: '2' })).toHaveAttribute('aria-checked', 'true')
    expect(nps.getByRole('radio', { name: '2' })).toHaveFocus()
    expect(screen.getAllByRole('radiogroup', { name: /^Đánh giá phiên / })).toHaveLength(sessions.length)
    for (const s of sessions) expect(screen.getByRole('radiogroup', { name: `Đánh giá phiên ${s.title}` })).toBeInTheDocument()
  })

  it('submits a valid survey: toast, thank-you state, session ratings saved, organizer total +1', async () => {
    const attendee = await api.attendees.get('att-demo')
    const sessions = (await api.program.list({ eventId: 'e1' })).filter((s) => attendee.scheduleSessionIds.includes(s.id))
    const first = sessions[0]!
    const beforeCount = (await api.feedback.list({ eventId: 'e1' })).length
    const view = renderApp({ route: '/feedback', user: demoUser('attendee') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('radio', { name: '9', checked: false }))
    await user.click(within(overall()).getByRole('radio', { name: '5 sao' }))
    await user.click(within(screen.getByRole('radiogroup', { name: `Đánh giá phiên ${first.title}` })).getByRole('radio', { name: '4 sao' }))
    await user.type(screen.getByLabelText(/Nhận xét/), 'Chương trình rất hay')
    await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }))

    expect(await screen.findByText('Cảm ơn bạn đã đánh giá!')).toBeInTheDocument()
    expect(await screen.findByText('Đã ghi nhận đánh giá của bạn')).toBeInTheDocument()
    const saved = (await api.feedback.list({ eventId: 'e1', attendeeId: 'att-demo' })).at(-1)!
    expect(saved).toMatchObject({ nps: 9, rating: 5, comment: 'Chương trình rất hay', sessionRatings: [{ sessionId: first.id, rating: 4 }] })

    await user.click(screen.getByRole('button', { name: 'Gửi đánh giá khác' }))
    expect(await screen.findByRole('button', { name: 'Gửi đánh giá' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '9' })).toHaveAttribute('aria-checked', 'false')
    view.unmount()

    renderApp({ route: '/feedback', user: demoUser('organizer') })
    expect(await screen.findByText('Tổng phản hồi')).toBeInTheDocument()
    expect(totalOf()).toHaveTextContent(String(beforeCount + 1))
  })
})

describe('organizer results', () => {
  it('shows NPS, distribution, per-session averages, AI summary and a searchable comments table for e3', async () => {
    const rows = await api.feedback.list({ eventId: 'e3' })
    const nps = computeNps(rows.map((f) => f.nps))
    const summary = await api.ai.summarizeFeedback('e3')
    renderApp({ route: '/feedback', user: demoUser('organizer'), eventId: 'e3' })
    expect(await screen.findByText('Tổng phản hồi')).toBeInTheDocument()
    expect(totalOf()).toHaveTextContent(String(rows.length))
    expect(screen.getByRole('img', { name: new RegExp(`^Chỉ số NPS ${Math.round(nps.nps)},`) })).toBeInTheDocument()
    expect(screen.getByText(`${nps.promoters} · ${Math.round((nps.promoters / nps.total) * 100)}%`)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /phân bố điểm NPS/ })).toBeInTheDocument()
    expect(screen.getByText('Điểm trung bình theo phiên')).toBeInTheDocument()

    expect(await screen.findByText(summary.summary)).toBeInTheDocument()
    expect(screen.getByText('Mô phỏng')).toBeInTheDocument()
    const topics = within(screen.getByRole('list', { name: 'Chủ đề được nhắc đến' }))
    for (const t of summary.topics) expect(topics.getByText(`${t.topic} · ${t.count}`)).toBeInTheDocument()

    const user = userEvent.setup()
    await user.type(screen.getByRole('searchbox', { name: 'Tìm nhận xét…' }), 'wifi')
    const comments = within(screen.getByRole('heading', { name: 'Nhận xét của người tham dự' }).closest('section')!)
    const body = comments.getAllByRole('row').slice(1)
    expect(body.length).toBeGreaterThan(0)
    for (const row of body) expect(row.textContent?.toLowerCase()).toContain('wifi')
  })

  it('shows the empty state with a hint for an event without feedback', async () => {
    renderApp({ route: '/feedback', user: demoUser('organizer'), eventId: 'e1' })
    expect(await screen.findByText('Chưa có đánh giá cho sự kiện này')).toBeInTheDocument()
    expect(screen.getByText('Chọn sự kiện đã kết thúc để xem đánh giá.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Tổng phản hồi')).not.toBeInTheDocument())
  })
})
