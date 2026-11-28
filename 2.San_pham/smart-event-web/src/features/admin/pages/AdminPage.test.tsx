import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { ROLES } from '@/domain'
import { formatDateTime } from '@/lib/domain/format'
import { MODULE_KEYS, MODULE_META, ROLE_LABEL } from '@/lib/permissions'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

const openTab = async (name: string) => {
  await userEvent.setup().click(await screen.findByRole('tab', { name }))
}

describe('Admin page', () => {
  it('lists users with their role label and linked profile', async () => {
    const users = await api.users.list({})
    renderApp({ route: '/admin', user: demoUser('admin') })
    for (const u of users) {
      const row = (await screen.findByRole('cell', { name: u.name })).closest('tr') as HTMLElement
      expect(within(row).getByText(u.email)).toBeInTheDocument()
      expect(within(row).getByText(ROLE_LABEL[u.role])).toBeInTheDocument()
    }
    const vendor = (screen.getByRole('cell', { name: demoUser('vendor').name })).closest('tr') as HTMLElement
    expect(within(vendor).getByText(`Nhà cung cấp · ${demoUser('vendor').vendorId}`)).toBeInTheDocument()
  })

  it('renders the read-only permission matrix: one row per role, one column per module', async () => {
    renderApp({ route: '/admin', user: demoUser('admin') })
    await openTab('Phân quyền')
    const table = await screen.findByRole('table', { name: 'Ma trận phân quyền' })
    const rowHeaders = within(table).getAllByRole('rowheader')
    expect(rowHeaders).toHaveLength(6)
    expect(rowHeaders.map((h) => h.textContent)).toEqual(ROLES.map((r) => ROLE_LABEL[r]))
    for (const key of MODULE_KEYS) expect(within(table).getByRole('columnheader', { name: MODULE_META[key].label })).toBeInTheDocument()
    const adminRow = rowHeaders[0]?.closest('tr') as HTMLElement
    expect(within(adminRow).getAllByText('Quản lý')).toHaveLength(2)
    expect(within(adminRow).getAllByText('Xem')).toHaveLength(3)
    expect(screen.getByText(/src\/lib\/permissions\.ts/)).toBeInTheDocument()
    expect(within(table).queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows the audit log newest first with user names, and filters by search', async () => {
    const logs = await api.audit.list({})
    renderApp({ route: '/admin', user: demoUser('admin') })
    await openTab('Nhật ký')
    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    const newest = logs[0]
    expect(newest).toBeDefined()
    expect(within(rows[0] as HTMLElement).getByText(newest?.action ?? '')).toBeInTheDocument()
    expect(within(rows[0] as HTMLElement).getByText(formatDateTime(newest?.at ?? ''))).toBeInTheDocument()
    expect(within(table).getAllByText('Trần Quốc Bảo').length).toBeGreaterThan(0)

    await userEvent.setup().type(screen.getByPlaceholderText('Tìm trong nhật ký…'), 'giảm giá')
    const filtered = within(screen.getByRole('table')).getAllByRole('row').slice(1)
    expect(filtered).toHaveLength(1)
    expect(within(filtered[0] as HTMLElement).getByText('Tạo mã giảm giá TECH20')).toBeInTheDocument()
  })

  it('records new mutations in the audit log', async () => {
    await api.events.create({ name: 'Hội thảo mới', venue: 'HN', startAt: '2031-06-10T01:00:00.000Z', endAt: '2031-06-10T09:00:00.000Z', capacity: 50 }, 'u-organizer')
    const newest = (await api.audit.list({ limit: 1 }))[0]
    renderApp({ route: '/admin', user: demoUser('admin') })
    await openTab('Nhật ký')
    const first = within(await screen.findByRole('table')).getAllByRole('row')[1] as HTMLElement
    expect(within(first).getByText(newest?.action ?? '')).toBeInTheDocument()
    expect(within(first).getByText('Nguyễn Thu Hà')).toBeInTheDocument()
  })
})
