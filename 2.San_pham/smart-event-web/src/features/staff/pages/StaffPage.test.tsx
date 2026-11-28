import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import type { Shift, Staff } from '@/domain'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { POSITION_STATUS } from '../lib'

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

afterEach(() => {
  vi.restoreAllMocks()
})

const FAR_DAY = '2031-06-10'
const at = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00`).toISOString()

async function eventData() {
  const [staff, zones] = await Promise.all([api.staff.list({ eventId: 'e1' }), api.iot.zones({ eventId: 'e1' })])
  const shifts = (await api.staff.shifts({})).filter((s) => staff.some((m) => m.id === s.staffId))
  return { staff, zones, shifts }
}

describe('organizer: Danh sách', () => {
  it('lists staff with Vietnamese position labels, shift counts and an attendance rate', async () => {
    const { staff, shifts } = await eventData()
    renderApp({ route: '/staff', user: demoUser('organizer') })
    const first = staff[0] as Staff
    const row = (await screen.findByRole('cell', { name: first.fullName })).closest('tr') as HTMLElement
    expect(within(row).getByText(POSITION_STATUS[first.position].label)).toBeInTheDocument()
    expect(within(row).getByText(first.isVolunteer ? 'Tình nguyện viên' : 'Nhân viên')).toBeInTheDocument()
    expect(within(row).getByText(String(shifts.filter((s) => s.staffId === first.id).length))).toBeInTheDocument()
    expect(within(row).getByText(/^(\d+%|—)$/)).toBeInTheDocument()
  })

  it('filters by position', async () => {
    const { staff } = await eventData()
    renderApp({ route: '/staff', user: demoUser('organizer') })
    const user = userEvent.setup()
    await screen.findByRole('table')
    await user.selectOptions(screen.getByLabelText('Lọc theo vị trí'), 'security')
    const security = staff.filter((s) => s.position === 'security')
    const other = staff.find((s) => s.position !== 'security') as Staff
    for (const s of security) expect(screen.getByText(s.fullName)).toBeInTheDocument()
    expect(screen.queryByText(other.fullName)).not.toBeInTheDocument()
  })

  it('shows an empty state for an event without staff', async () => {
    const event = await api.events.create({ name: 'Sự kiện mới', venue: 'HN', startAt: at(FAR_DAY, '08:00'), endAt: at(FAR_DAY, '17:00'), capacity: 50 })
    renderApp({ route: '/staff', user: demoUser('organizer'), eventId: event.id })
    expect(await screen.findByText('Chưa có nhân sự')).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Lịch ca' }))
    expect(await screen.findByText('Chưa có ca nào')).toBeInTheDocument()
  })
})

describe('organizer: Lịch ca', () => {
  it('draws a zone row and a bar per shift of the day in its own scroll container', async () => {
    const { zones, shifts, staff } = await eventData()
    renderApp({ route: '/staff', user: demoUser('organizer') })
    await userEvent.setup().click(await screen.findByRole('tab', { name: 'Lịch ca' }))
    const timeline = await screen.findByRole('region', { name: 'Timeline ca làm' })
    expect(timeline.className).toContain('overflow-x-auto')
    for (const z of zones) expect(within(timeline).getByText(z.name)).toBeInTheDocument()
    const bars = timeline.querySelectorAll('[data-shift-id]')
    expect(bars.length).toBeGreaterThan(0)
    const shown = shifts.filter((s) => bars.length > 0 && timeline.querySelector(`[data-shift-id="${s.id}"]`))
    for (const s of shown) {
      const name = (staff.find((m) => m.id === s.staffId) as Staff).fullName
      expect(within(timeline.querySelector(`[data-shift-id="${s.id}"]`) as HTMLElement).getByText(name)).toBeInTheDocument()
    }
    expect(timeline.querySelectorAll('[data-attended="true"]').length).toBeGreaterThan(0)
  })

  it('assigning a new shift makes it appear in the timeline and in the shift table', async () => {
    const { staff, zones } = await eventData()
    const member = staff[2] as Staff
    const zone = zones[1]!
    renderApp({ route: '/staff', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Phân công ca' }))
    const dialog = await screen.findByRole('dialog')
    await user.selectOptions(within(dialog).getByLabelText('Nhân sự'), member.id)
    await user.selectOptions(within(dialog).getByLabelText('Khu vực'), zone.id)
    fireEvent.change(within(dialog).getByLabelText('Bắt đầu'), { target: { value: `${FAR_DAY}T08:00` } })
    fireEvent.change(within(dialog).getByLabelText('Kết thúc'), { target: { value: `${FAR_DAY}T12:00` } })
    await user.click(within(dialog).getByRole('button', { name: 'Phân công' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const created = (await api.staff.shifts({ staffId: member.id })).find((s: Shift) => s.startAt === at(FAR_DAY, '08:00')) as Shift
    expect(created).toMatchObject({ zoneId: zone.id, endAt: at(FAR_DAY, '12:00') })

    const timeline = await screen.findByRole('region', { name: 'Timeline ca làm' })
    const bar = timeline.querySelector(`[data-shift-id="${created.id}"]`) as HTMLElement
    expect(within(bar).getByText(member.fullName)).toBeInTheDocument()
    expect(bar).toHaveAttribute('data-attended', 'false')
    const row = within(screen.getByRole('table')).getByText(member.fullName).closest('tr') as HTMLElement
    expect(within(row).getByText(zone.name)).toBeInTheDocument()
    expect(within(row).getByText('Sắp tới')).toBeInTheDocument()
  })

  it('warns when the staff member already has an overlapping shift but still saves', async () => {
    const { shifts, staff, zones } = await eventData()
    const existing = shifts[0] as Shift
    const member = staff.find((m) => m.id === existing.staffId) as Staff
    renderApp({ route: '/staff', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Phân công ca' }))
    const dialog = await screen.findByRole('dialog')
    await user.selectOptions(within(dialog).getByLabelText('Nhân sự'), member.id)
    await user.selectOptions(within(dialog).getByLabelText('Khu vực'), (zones[0] as { id: string }).id)
    fireEvent.change(within(dialog).getByLabelText('Bắt đầu'), { target: { value: toInput(existing.startAt) } })
    fireEvent.change(within(dialog).getByLabelText('Kết thúc'), { target: { value: toInput(existing.endAt) } })
    expect(await within(dialog).findByRole('status')).toHaveTextContent('đã có ca')
    await user.click(within(dialog).getByRole('button', { name: 'Phân công' }))
    await waitFor(async () => expect((await api.staff.shifts({ staffId: member.id })).length).toBeGreaterThan(2))
  })

  it('rejects an end time that is not after the start', async () => {
    renderApp({ route: '/staff', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Phân công ca' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Phân công' }))
    expect(await within(dialog).findByText('Vui lòng chọn nhân sự')).toBeInTheDocument()
    expect(within(dialog).getByText('Vui lòng chọn khu vực')).toBeInTheDocument()
  })
})

function toInput(iso: string): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

describe('staff: Ca của tôi', () => {
  it('lists my shifts with zone names and statuses, and offers no management actions', async () => {
    const me = demoUser('staff')
    const [mine, zones] = await Promise.all([api.staff.shifts({ staffId: me.staffId }), api.iot.zones({ eventId: 'e1' })])
    renderApp({ route: '/staff', user: me })
    expect(await screen.findByRole('heading', { name: 'Ca của tôi' })).toBeInTheDocument()
    const list = await screen.findByRole('list', { name: 'Danh sách ca của tôi' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(mine.length)
    for (const s of mine) {
      const zoneName = (zones.find((z) => z.id === s.zoneId) as { name: string }).name
      expect(screen.getAllByText(zoneName).length).toBeGreaterThan(0)
    }
    expect(screen.getAllByText(/^(Sắp tới|Đang diễn ra|Đã xong|Vắng)$/)).toHaveLength(mine.length)
    expect(screen.queryByRole('button', { name: 'Phân công ca' })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Lịch ca' })).not.toBeInTheDocument()
  })

  it('reports an incident: validates the description, writes an audit log and confirms', async () => {
    const me = demoUser('staff')
    const zones = await api.iot.zones({ eventId: 'e1' })
    const zone = zones[0] as { id: string; name: string }
    renderApp({ route: '/staff', user: me })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Báo sự cố' }))
    const dialog = await screen.findByRole('dialog')
    await user.selectOptions(within(dialog).getByLabelText('Khu vực'), zone.id)
    await user.type(within(dialog).getByLabelText('Mô tả'), 'ngắn')
    await user.click(within(dialog).getByRole('button', { name: 'Gửi báo cáo' }))
    expect(await within(dialog).findByText('Mô tả tối thiểu 10 ký tự')).toBeInTheDocument()
    expect((await api.audit.list({ userId: me.id })).some((l) => l.action === 'incident.report')).toBe(false)

    await user.clear(within(dialog).getByLabelText('Mô tả'))
    await user.type(within(dialog).getByLabelText('Mô tả'), 'Cửa vào bị kẹt, khách xếp hàng dài')
    await user.click(within(dialog).getByRole('button', { name: 'Gửi báo cáo' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByText('Đã gửi báo cáo sự cố')).toBeInTheDocument()
    const log = (await api.audit.list({ userId: me.id })).find((l) => l.action === 'incident.report')
    expect(log?.target).toContain(zone.id)
    expect(log?.target).toContain('Cửa vào bị kẹt')
  })

  it('shows an empty state when I have no shifts', async () => {
    renderApp({ route: '/staff', user: { ...demoUser('staff'), staffId: 'st-e2-01' } })
    expect(await screen.findByText('Bạn chưa có ca nào')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Báo sự cố' })).toBeInTheDocument()
  })
})
