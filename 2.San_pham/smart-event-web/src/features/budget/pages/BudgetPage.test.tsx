import { cloneElement, type ReactElement } from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { budgetSummary } from '@/lib/domain/budget'
import { formatVnd } from '@/lib/domain/format'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'

// jsdom has no layout, so ResponsiveContainer would measure 0x0 and warn; give the chart a fixed size.
vi.mock('recharts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('recharts')>()),
  ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) => cloneElement(children, { width: 600, height: 288 }),
}))

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

const at = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00`).toISOString()
/** The table shows 10 rows per page, so narrow it with the search box. */
async function search(user: ReturnType<typeof userEvent.setup>, text: string): Promise<void> {
  const box = screen.getByRole('searchbox', { name: 'Tìm hạng mục…' })
  await user.clear(box)
  await user.type(box, text)
}
const rowOf = (name: string): HTMLElement => screen.getByText(name).closest('tr')!

describe('organizer budget', () => {
  it('shows the summary cards, the item rows and the income by source from the Api', async () => {
    const [items, incomes] = await Promise.all([api.budget.list({ eventId: 'e1' }), api.budget.incomes({ eventId: 'e1' })])
    const summary = budgetSummary(items, incomes)
    renderApp({ route: '/budget', user: demoUser('organizer') })
    expect(await screen.findByText('Tổng dự toán')).toBeInTheDocument()
    expect(screen.getAllByText(formatVnd(summary.planned)).length).toBeGreaterThan(0)
    expect(screen.getByText(`${Math.round(summary.usedPct)}% dự toán`)).toBeInTheDocument()
    expect(screen.getByText('Hạng mục vượt dự toán').closest('div')).toHaveTextContent(String(summary.overItems.length))
    expect(screen.getByText('Cân đối thu chi')).toBeInTheDocument()
    const first = items[0]!
    expect(rowOf(first.name)).toHaveAttribute('data-over', first.actual > first.planned ? 'true' : 'false')
    const user = userEvent.setup()
    for (const o of summary.overItems) {
      await search(user, o.name)
      expect(rowOf(o.name)).toHaveAttribute('data-over', 'true')
    }
    const sources = screen.getByRole('list', { name: 'Tổng thu theo nguồn' })
    for (const label of ['Bán vé', 'Tài trợ', 'Khác']) expect(within(sources).getByText(label)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Biểu đồ cột dự toán/ })).toBeInTheDocument()
  })

  it('editing an item actual above planned flags the row and raises the over-items count', async () => {
    const [items, incomes] = await Promise.all([api.budget.list({ eventId: 'e1' }), api.budget.incomes({ eventId: 'e1' })])
    const target = items.find((i) => i.actual <= i.planned)!
    const before = budgetSummary(items, incomes).overItems.length
    renderApp({ route: '/budget', user: demoUser('organizer') })
    const user = userEvent.setup()
    await screen.findByText(target.name)
    expect(rowOf(target.name)).toHaveAttribute('data-over', 'false')
    await user.click(screen.getByRole('button', { name: `Sửa hạng mục: ${target.name}` }))
    const actual = await screen.findByLabelText('Thực chi (₫)')
    await user.clear(actual)
    await user.type(actual, (target.planned + 1_250_000).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'))
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    await waitFor(() => expect(rowOf(target.name)).toHaveAttribute('data-over', 'true'))
    expect(rowOf(target.name)).toHaveClass('text-red-700')
    expect(screen.getByText('Hạng mục vượt dự toán').closest('div')).toHaveTextContent(String(before + 1))
    expect((await api.budget.get(target.id)).actual).toBe(target.planned + 1_250_000)
  })

  it('adds a new item and rejects invalid money', async () => {
    renderApp({ route: '/budget', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /Thêm hạng mục/ }))
    await user.type(await screen.findByLabelText('Tên hạng mục'), 'Quà lưu niệm')
    await user.selectOptions(screen.getByLabelText('Danh mục'), 'marketing')
    const planned = screen.getByLabelText('Dự toán (₫)')
    await user.clear(planned)
    await user.type(planned, '-5')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(await screen.findByText(/Dự toán phải là số nguyên không âm/)).toBeInTheDocument()
    await user.clear(planned)
    await user.type(planned, '2.000.000')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await search(user, 'Quà lưu niệm')
    expect(await screen.findByText('Quà lưu niệm')).toBeInTheDocument()
    const saved = (await api.budget.list({ eventId: 'e1' })).find((i) => i.name === 'Quà lưu niệm')
    expect(saved).toMatchObject({ category: 'marketing', planned: 2_000_000, actual: 0 })
  })

  it('shows empty states without NaN for an event with no budget', async () => {
    const event = await api.events.create({ name: 'Sự kiện mới', venue: 'HN', startAt: at('2031-06-10', '08:00'), endAt: at('2031-06-10', '17:00'), capacity: 50 })
    renderApp({ route: '/budget', user: demoUser('organizer'), eventId: event.id })
    expect(await screen.findByText('Chưa có hạng mục ngân sách')).toBeInTheDocument()
    expect(screen.getByText('Chưa có khoản thu')).toBeInTheDocument()
    expect(screen.getByText('Chưa có dữ liệu biểu đồ')).toBeInTheDocument()
    expect(screen.getByText('0% dự toán')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/)
  })
})
