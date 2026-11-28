import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { formatDate } from '@/lib/domain/format'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { dayKey, sessionDays, sessionsOnDay } from '../lib'

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

afterEach(() => {
  vi.restoreAllMocks()
})

const dayLabel = (day: string): string => formatDate(`${day}T12:00:00`)

describe('organizer agenda', () => {
  it('shows a column per room, one block per session of the day and no conflicts in the seed', async () => {
    const [sessions, rooms] = await Promise.all([api.program.list({ eventId: 'e1' }), api.program.rooms({ eventId: 'e1' })])
    const [firstDay = ''] = sessionDays(sessions)
    renderApp({ route: '/program', user: demoUser('organizer') })
    const grid = await screen.findByRole('region', { name: 'Lưới agenda' })
    for (const room of rooms) expect(within(grid).getByText(room.name)).toBeInTheDocument()
    for (const s of sessionsOnDay(sessions, firstDay)) {
      expect(within(grid).getByRole('button', { name: `Sửa phiên: ${s.title}` })).toBeInTheDocument()
    }
    expect(within(grid).getAllByRole('button')).toHaveLength(sessionsOnDay(sessions, firstDay).length)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(grid.className).toContain('overflow-x-auto')
  })

  it('switches day with the tabs', async () => {
    const sessions = await api.program.list({ eventId: 'e1' })
    const [, secondDay = ''] = sessionDays(sessions)
    renderApp({ route: '/program', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: dayLabel(secondDay) }))
    const grid = screen.getByRole('region', { name: 'Lưới agenda' })
    for (const s of sessionsOnDay(sessions, secondDay)) {
      expect(within(grid).getByRole('button', { name: `Sửa phiên: ${s.title}` })).toBeInTheDocument()
    }
    expect(within(grid).getAllByRole('button')).toHaveLength(sessionsOnDay(sessions, secondDay).length)
  })

  /** Creates a known session at 09:00-10:00 of the first day (the dialog default time) in the given room. */
  async function createBase(roomId: string, title: string, speakerIds: string[] = []) {
    const [day = ''] = sessionDays(await api.program.list({ eventId: 'e1' }))
    return api.program.upsertSession({
      eventId: 'e1', roomId, title, track: 'AI', speakerIds,
      startAt: new Date(`${day}T09:00`).toISOString(), endAt: new Date(`${day}T10:00`).toISOString(),
    })
  }

  it('warns about a new session in the same room and time, previews it live, and still saves it', async () => {
    const rooms = await api.program.rooms({ eventId: 'e1' })
    const room = rooms[rooms.length - 1]!
    const clash = await createBase(room.id, 'Phiên nền trùng phòng')
    renderApp({ route: '/program', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Thêm phiên' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Tên phiên'), 'Phiên thử trùng phòng')
    await user.selectOptions(within(dialog).getByLabelText('Track'), 'AI')
    await user.selectOptions(within(dialog).getByLabelText('Phòng'), room.id)
    const preview = await within(dialog).findByRole('status')
    expect(preview).toHaveTextContent('Trùng phòng')
    expect(preview).toHaveTextContent(clash.title)
    expect(preview).toHaveTextContent(room.name)

    await user.click(within(dialog).getByRole('button', { name: 'Thêm phiên' }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Phiên thử trùng phòng'))
    expect(screen.getByRole('alert')).toHaveTextContent('Trùng phòng')
    const saved = (await api.program.list({ eventId: 'e1' })).find((x) => x.title === 'Phiên thử trùng phòng')
    expect(saved).toMatchObject({ roomId: room.id, track: 'AI', eventId: 'e1' })
    expect(dayKey(saved!.startAt)).toBe(dayKey(clash.startAt))
    const grid = screen.getByRole('region', { name: 'Lưới agenda' })
    expect(within(grid).getByRole('button', { name: 'Sửa phiên: Phiên nền trùng phòng' })).toBeInTheDocument()
    expect(within(grid).getByRole('button', { name: 'Sửa phiên: Phiên thử trùng phòng' })).toBeInTheDocument()
  })

  it('warns when a speaker is double-booked', async () => {
    const rooms = await api.program.rooms({ eventId: 'e1' })
    const speaker = (await api.program.speakers())[0]!
    await createBase(rooms[1]!.id, 'Phiên nền diễn giả', [speaker.id])
    renderApp({ route: '/program', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Thêm phiên' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Tên phiên'), 'Phiên trùng diễn giả')
    await user.selectOptions(within(dialog).getByLabelText('Track'), 'Cloud')
    await user.selectOptions(within(dialog).getByLabelText('Phòng'), rooms[2]!.id)
    await user.click(within(dialog).getByRole('checkbox', { name: speaker.name }))
    const preview = await within(dialog).findByRole('status')
    expect(preview).toHaveTextContent('Trùng diễn giả')
    expect(preview).toHaveTextContent(speaker.name)
    expect(preview).toHaveTextContent('Phiên nền diễn giả')
  })

  it('draws two sessions of the same room and time side by side instead of hiding one', async () => {
    const rooms = await api.program.rooms({ eventId: 'e1' })
    await createBase(rooms[0]!.id, 'Phiên A song song')
    await createBase(rooms[0]!.id, 'Phiên B song song')
    renderApp({ route: '/program', user: demoUser('organizer') })
    const a = await screen.findByRole('button', { name: 'Sửa phiên: Phiên A song song' })
    const b = screen.getByRole('button', { name: 'Sửa phiên: Phiên B song song' })
    expect(a.style.width).not.toBe('calc(100% - 4px)')
    expect(a.style.width).toBe(b.style.width)
    expect(new Set([a.style.marginLeft, b.style.marginLeft]).size).toBe(2)
  })

  it('shows sessions of an unknown room in a "Chưa xếp phòng" column and keeps them editable', async () => {
    await api.program.upsertSession({
      eventId: 'e1', roomId: 'r-khong-ton-tai', title: 'Phiên mồ côi', track: 'IoT', speakerIds: [],
      startAt: new Date(2026, 10, 23, 11, 0).toISOString(), endAt: new Date(2026, 10, 23, 12, 0).toISOString(),
    })
    renderApp({ route: '/program', user: demoUser('organizer') })
    const grid = await screen.findByRole('region', { name: 'Lưới agenda' })
    expect(within(grid).getByText('Chưa xếp phòng')).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(within(grid).getByRole('button', { name: 'Sửa phiên: Phiên mồ côi' }))
    expect(await within(await screen.findByRole('dialog')).findByLabelText('Tên phiên')).toHaveValue('Phiên mồ côi')
  })

  it('switches to the day of a session saved on another day', async () => {
    renderApp({ route: '/program', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Thêm phiên' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Tên phiên'), 'Phiên cuối năm')
    await user.selectOptions(within(dialog).getByLabelText('Track'), 'Startup')
    fireEvent.change(within(dialog).getByLabelText('Bắt đầu'), { target: { value: '2026-12-31T09:00' } })
    fireEvent.change(within(dialog).getByLabelText('Kết thúc'), { target: { value: '2026-12-31T10:00' } })
    await user.click(within(dialog).getByRole('button', { name: 'Thêm phiên' }))
    expect(await screen.findByRole('tab', { name: '31/12/2026', selected: true })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Sửa phiên: Phiên cuối năm' })).toBeInTheDocument()
  })

  it('rejects an end that is not after the start and does not save', async () => {
    renderApp({ route: '/program', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Thêm phiên' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Thêm phiên' }))
    expect(await within(dialog).findByText('Vui lòng nhập tên phiên')).toBeInTheDocument()
    expect(within(dialog).getByText('Vui lòng chọn track')).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText('Tên phiên'), 'Phiên lỗi giờ')
    await user.selectOptions(within(dialog).getByLabelText('Track'), 'IoT')
    await user.clear(within(dialog).getByLabelText('Kết thúc'))
    await user.type(within(dialog).getByLabelText('Kết thúc'), '2026-01-01T08:00')
    await user.click(within(dialog).getByRole('button', { name: 'Thêm phiên' }))
    expect(await within(dialog).findByText('Giờ kết thúc phải sau giờ bắt đầu')).toBeInTheDocument()
    expect((await api.program.list({ eventId: 'e1' })).some((s) => s.title === 'Phiên lỗi giờ')).toBe(false)
  })

  it('edits a session from its block', async () => {
    const target = (await api.program.list({ eventId: 'e1' }))[0]!
    renderApp({ route: '/program', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: `Sửa phiên: ${target.title}` }))
    const dialog = await screen.findByRole('dialog')
    const title = within(dialog).getByLabelText('Tên phiên')
    expect(title).toHaveValue(target.title)
    await user.clear(title)
    await user.type(title, 'Tiêu đề đã sửa')
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }))
    expect(await screen.findByRole('button', { name: 'Sửa phiên: Tiêu đề đã sửa' })).toBeInTheDocument()
    expect((await api.program.get(target.id)).title).toBe('Tiêu đề đã sửa')
  })

  it('shows an EmptyState without sessions', async () => {
    vi.spyOn(api.program, 'list').mockResolvedValue([])
    renderApp({ route: '/program', user: demoUser('organizer') })
    expect(await screen.findByText('Chưa có phiên nào')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Lưới agenda' })).not.toBeInTheDocument()
  })
})

describe('attendee program', () => {
  it('lists sessions by day, filters by track and shows the AI card with reasons and the simulated badge', async () => {
    const sessions = await api.program.list({ eventId: 'e1' })
    const recs = await api.ai.recommendSessions('att-demo', 3)
    renderApp({ route: '/program', user: demoUser('attendee') })
    const user = userEvent.setup()
    for (const day of sessionDays(sessions)) expect(await screen.findByRole('region', { name: `Ngày ${dayLabel(day)}` })).toBeInTheDocument()

    const card = screen.getByText('AI gợi ý cho bạn').closest('[data-slot="card"]') as HTMLElement
    expect(within(card).getByText('Mô phỏng')).toBeInTheDocument()
    expect(recs.length).toBeGreaterThan(0)
    const items = await within(card).findAllByRole('listitem')
    expect(items).toHaveLength(recs.length)
    recs.forEach((rec, i) => {
      expect(within(items[i]!).getByText(rec.session.title)).toBeInTheDocument()
      expect(within(items[i]!).getByText(rec.reason)).toBeInTheDocument()
    })

    const cloud = sessions.filter((s) => s.track === 'Cloud')
    await user.click(screen.getByRole('button', { name: 'Cloud' }))
    const list = screen.getAllByRole('region', { name: /^Ngày/ })
    expect(list.flatMap((r) => within(r).getAllByRole('listitem'))).toHaveLength(cloud.length)
    await user.click(screen.getByRole('button', { name: 'Tất cả' }))
    expect(screen.getAllByRole('region', { name: /^Ngày/ }).flatMap((r) => within(r).getAllByRole('listitem'))).toHaveLength(sessions.length)
  })

  it('adds a session to "Lịch của tôi" and removes it again', async () => {
    const recs = await api.ai.recommendSessions('att-demo', 3)
    const pick = recs[0]!.session
    renderApp({ route: '/program', user: demoUser('attendee') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: `Thêm vào lịch: ${pick.title}` }))
    expect(await screen.findByRole('button', { name: `Bỏ khỏi lịch: ${pick.title}` })).toBeInTheDocument()
    expect((await api.attendees.get('att-demo')).scheduleSessionIds).toContain(pick.id)

    await user.click(screen.getByRole('tab', { name: /Lịch của tôi/ }))
    const panel = await screen.findByRole('tabpanel')
    expect(within(panel).getByText(pick.title)).toBeInTheDocument()
    await user.click(within(panel).getByRole('button', { name: `Bỏ khỏi lịch: ${pick.title}` }))
    await waitFor(() => expect(within(screen.getByRole('tabpanel')).queryByText(pick.title)).not.toBeInTheDocument())
    expect((await api.attendees.get('att-demo')).scheduleSessionIds).not.toContain(pick.id)
  })

  it('warns inline when a session overlaps the personal schedule, but still allows adding it', async () => {
    const attendee = await api.attendees.get('att-demo')
    const sessions = await api.program.list({ eventId: 'e1' })
    const mine = sessions.find((s) => s.id === attendee.scheduleSessionIds[0])!
    const clash = sessions.find((s) => s.id !== mine.id && s.startAt === mine.startAt && s.endAt === mine.endAt && !attendee.scheduleSessionIds.includes(s.id))!
    renderApp({ route: '/program', user: demoUser('attendee') })
    const user = userEvent.setup()
    const row = (await screen.findByRole('button', { name: `Thêm vào lịch: ${clash.title}` })).closest('li') as HTMLElement
    expect(within(row).getByText(new RegExp(`Trùng giờ với:.*${mine.title}`))).toBeInTheDocument()
    await user.click(within(row).getByRole('button', { name: `Thêm vào lịch: ${clash.title}` }))
    expect(await within(row).findByRole('button', { name: `Bỏ khỏi lịch: ${clash.title}` })).toBeInTheDocument()
    expect((await api.attendees.get('att-demo')).scheduleSessionIds).toContain(clash.id)
  })

  it('shows an EmptyState for an empty personal schedule', async () => {
    const attendee = await api.attendees.get('att-demo')
    for (const id of attendee.scheduleSessionIds) await api.attendees.toggleSchedule('att-demo', id)
    renderApp({ route: '/program', user: demoUser('attendee') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: /Lịch của tôi \(0\)/ }))
    expect(await screen.findByText('Lịch của bạn đang trống')).toBeInTheDocument()
  })

  it('shows an EmptyState when the event has no sessions', async () => {
    vi.spyOn(api.program, 'list').mockResolvedValue([])
    renderApp({ route: '/program', user: demoUser('attendee') })
    expect(await screen.findByText('Chưa có phiên nào')).toBeInTheDocument()
  })

  it('gives staff the read-only list without schedule actions', async () => {
    const sessions = await api.program.list({ eventId: 'e1' })
    renderApp({ route: '/program', user: demoUser('staff') })
    expect(await screen.findByText(sessions[0]!.title)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Thêm vào lịch/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /Lịch của tôi/ })).not.toBeInTheDocument()
    expect(screen.queryByText('AI gợi ý cho bạn')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Thêm phiên' })).not.toBeInTheDocument()
  })
})
