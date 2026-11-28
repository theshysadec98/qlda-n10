import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { useSession } from '@/stores/session'
import { ganttRange } from '../lib'

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

/** Fills the wizard up to the final step and returns the user-event instance. */
async function fillWizard(name: string, start: string, end: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Tên sự kiện'), name)
  await user.type(screen.getByLabelText('Địa điểm'), 'Trung tâm Hội nghị, Đà Nẵng')
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }))
  await user.type(await screen.findByLabelText(/Sức chứa/), '600')
  fireEvent.change(screen.getByLabelText('Bắt đầu'), { target: { value: start } })
  fireEvent.change(screen.getByLabelText('Kết thúc'), { target: { value: end } })
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }))
  return user
}

describe('events list', () => {
  it('shows every seeded event as a card linking to its detail', async () => {
    const events = await api.events.list({})
    renderApp({ route: '/events', user: demoUser('organizer') })
    for (const event of events) {
      const heading = await screen.findByRole('heading', { name: event.name })
      expect(heading.closest('a')).toHaveAttribute('href', `/events/${event.id}`)
    }
    expect(screen.getByRole('link', { name: /Tạo sự kiện/ })).toHaveAttribute('href', '/events/new')
  })

  it('shows an EmptyState when there are no events', async () => {
    vi.spyOn(api.events, 'list').mockResolvedValue([])
    renderApp({ route: '/events', user: demoUser('organizer') })
    expect(await screen.findByText('Chưa có sự kiện')).toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('hides the create action for the view-only admin and blocks the wizard route', async () => {
    renderApp({ route: '/events', user: demoUser('admin') })
    expect(await screen.findByRole('heading', { name: 'Vietnam Tech Summit 2026' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Tạo sự kiện/ })).not.toBeInTheDocument()
  })

  it('redirects admin away from /events/new', async () => {
    renderApp({ route: '/events/new', user: demoUser('admin') })
    expect(await screen.findByText('Không có quyền truy cập')).toBeInTheDocument()
    expect(screen.queryByLabelText('Tên sự kiện')).not.toBeInTheDocument()
  })
})

describe('create wizard', () => {
  it('blocks step 1 until name and venue are given', async () => {
    renderApp({ route: '/events/new', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Tiếp tục' }))
    expect(await screen.findByText('Vui lòng nhập tên sự kiện')).toBeInTheDocument()
    expect(screen.getByText('Vui lòng nhập địa điểm')).toBeInTheDocument()
    expect(screen.queryByLabelText(/Sức chứa/)).not.toBeInTheDocument()
  })

  it('reports an error when the end is before the start and does not advance', async () => {
    renderApp({ route: '/events/new', user: demoUser('organizer') })
    await fillWizard('Sự kiện thử', '2027-03-02T09:00', '2027-03-01T09:00')
    expect(await screen.findByText('Thời gian kết thúc phải sau thời gian bắt đầu')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tạo sự kiện' })).not.toBeInTheDocument()
  })

  it('creates the event, selects it, opens its detail and shows an EmptyState in Công việc', async () => {
    renderApp({ route: '/events/new', user: demoUser('organizer') })
    const user = await fillWizard('Hội nghị Dữ liệu 2027', '2027-03-01T09:00', '2027-03-02T17:00')
    expect(await screen.findByText('Hội nghị Dữ liệu 2027')).toBeInTheDocument()
    expect(screen.getByText('600 người')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tạo sự kiện' }))

    expect(await screen.findByRole('heading', { name: 'Hội nghị Dữ liệu 2027' })).toBeInTheDocument()
    const created = (await api.events.list({})).find((e) => e.name === 'Hội nghị Dữ liệu 2027')
    expect(created?.status).toBe('draft')
    expect(created?.capacity).toBe(600)
    expect(useSession.getState().eventId).toBe(created?.id)

    await user.click(screen.getByRole('tab', { name: 'Công việc' }))
    expect(await screen.findByText('Chưa có công việc')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Timeline' }))
    expect(await screen.findByText('Chưa có công việc để dựng timeline')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Tổng quan' }))
    expect(await screen.findAllByText('0/0')).toHaveLength(2)
    expect(screen.getAllByText(/^0% tiến độ/)).toHaveLength(2)
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/)

    await user.click(screen.getByRole('link', { name: /Danh sách/ }))
    expect(await screen.findByRole('heading', { name: 'Hội nghị Dữ liệu 2027' })).toBeInTheDocument()
  })
})

describe('event detail', () => {
  it('lists milestones in date order with their state', async () => {
    const milestones = await api.milestones.list({ eventId: 'e1' })
    renderApp({ route: '/events/e1?tab=milestones', user: demoUser('organizer') })
    const panel = await screen.findByRole('tabpanel')
    const items = await within(panel).findAllByRole('listitem')
    expect(items).toHaveLength(milestones.length)
    const expected = [...milestones].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt)).map((m) => m.title)
    expect(items.map((li) => li.textContent)).toEqual(expected.map((t) => expect.stringContaining(t)))
  })

  it('groups tasks into four columns and moves a card with the menu', async () => {
    const tasks = await api.tasks.list({ eventId: 'e1' })
    const todo = tasks.find((t) => t.status === 'todo')
    if (!todo) throw new Error('Seed has no todo task')
    renderApp({ route: '/events/e1?tab=tasks', user: demoUser('organizer') })
    const user = userEvent.setup()
    for (const title of ['Cần làm', 'Đang làm', 'Đang duyệt', 'Hoàn thành']) {
      expect(await screen.findByRole('region', { name: title })).toBeInTheDocument()
    }
    const todoColumn = screen.getByRole('region', { name: 'Cần làm' })
    expect(within(todoColumn).getByText(todo.title)).toBeInTheDocument()

    await user.click(within(todoColumn).getByRole('button', { name: `Chuyển trạng thái: ${todo.title}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Đang duyệt' }))

    await waitFor(() => expect(within(screen.getByRole('region', { name: 'Đang duyệt' })).getByText(todo.title)).toBeInTheDocument())
    expect(within(screen.getByRole('region', { name: 'Cần làm' })).queryByText(todo.title)).not.toBeInTheDocument()
    expect((await api.tasks.get(todo.id)).status).toBe('review')
  })

  it('is view-only for admin: no move menu on cards', async () => {
    renderApp({ route: '/events/e1?tab=tasks', user: demoUser('admin') })
    expect(await screen.findByRole('region', { name: 'Cần làm' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Chuyển trạng thái/ })).not.toBeInTheDocument()
  })

  it('draws a bar for every task over the full span, in a day grid with a today marker, scrolling in its own container', async () => {
    const tasks = await api.tasks.list({ eventId: 'e1' })
    const range = ganttRange(tasks)
    renderApp({ route: '/events/e1?tab=timeline', user: demoUser('organizer') })
    const region = await screen.findByRole('region', { name: 'Timeline công việc' })
    expect(within(region).getAllByRole('img')).toHaveLength(tasks.length)
    for (const task of tasks) expect(within(region).getByText(task.title)).toBeInTheDocument()
    expect(within(region).getByText('Thiết kế bộ nhận diện và backdrop')).toBeInTheDocument()
    expect(within(region).getByTestId('gantt-today')).toBeInTheDocument()
    expect(region.className).toContain('overflow-x-auto')
    expect(range?.days).toBeGreaterThan(45)
    expect((region.firstElementChild as HTMLElement).style.gridTemplateColumns).toContain(`repeat(${range?.days}`)
    expect(screen.queryByText(/đang hiển thị/)).not.toBeInTheDocument()
  })

  it('shows an error state for an unknown event', async () => {
    renderApp({ route: '/events/nope', user: demoUser('organizer') })
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})
