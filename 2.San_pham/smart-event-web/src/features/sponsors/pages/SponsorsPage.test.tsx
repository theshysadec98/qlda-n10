import { cloneElement, type ReactElement } from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { parseCsv } from '@/lib/csv'
import { formatVnd } from '@/lib/domain/format'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { visitsByHour } from '../lib'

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

const at = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00`).toISOString()

/** jsdom's Blob is not a Node Blob, so read it with FileReader. */
function readBlob(blob: Blob | undefined): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    if (!blob) return reject(new Error('Chưa có Blob'))
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(blob)
  })
}

describe('organizer', () => {
  it('shows the stat cards and puts every sponsorship in the column of its stage', async () => {
    const [sponsors, sponsorships] = await Promise.all([api.sponsors.list({}), api.sponsors.sponsorships({ eventId: 'e1' })])
    const committed = sponsorships.filter((s) => s.stage === 'signed' || s.stage === 'paid').reduce((sum, s) => sum + s.amount, 0)
    renderApp({ route: '/sponsors', user: demoUser('organizer') })
    expect(await screen.findByText('Tổng đã cam kết')).toBeInTheDocument()
    expect(screen.getAllByText(formatVnd(committed)).length).toBeGreaterThan(0)
    expect(screen.getByText('Hạng Kim cương')).toBeInTheDocument()
    const lead = sponsorships.find((s) => s.stage === 'lead')!
    const name = sponsors.find((s) => s.id === lead.sponsorId)!.name
    const column = await screen.findByRole('region', { name: 'Tiềm năng' })
    expect(within(column).getByText(name)).toBeInTheDocument()
    expect(within(column).getByText('Bạc')).toBeInTheDocument()
    expect(within(column).getByText(formatVnd(lead.amount))).toBeInTheDocument()
  })

  it('moving a card to another stage updates its column and the Api', async () => {
    const sponsorships = await api.sponsors.sponsorships({ eventId: 'e1' })
    const lead = sponsorships.find((s) => s.stage === 'lead')!
    const name = (await api.sponsors.get(lead.sponsorId)).name
    renderApp({ route: '/sponsors', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: `Chuyển giai đoạn: ${name}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Đã ký' }))
    await waitFor(() => expect(within(screen.getByRole('region', { name: 'Đã ký' })).getByText(name)).toBeInTheDocument())
    expect(within(screen.getByRole('region', { name: 'Tiềm năng' })).queryByText(name)).not.toBeInTheDocument()
    expect((await api.sponsors.sponsorships({ eventId: 'e1' })).find((s) => s.id === lead.id)?.stage).toBe('signed')
  })

  it('ticks a benefit in the checklist and updates the progress', async () => {
    const lead = (await api.sponsors.sponsorships({ eventId: 'e1' })).find((s) => s.stage === 'lead')!
    const name = (await api.sponsors.get(lead.sponsorId)).name
    const benefit = (await api.sponsors.benefits({ sponsorshipId: lead.id }))[0]!
    expect(benefit.done).toBe(false)
    renderApp({ route: '/sponsors', user: demoUser('organizer') })
    const checkbox = await screen.findByRole('checkbox', { name: `${benefit.title} (${name})` })
    expect(checkbox).not.toBeChecked()
    await userEvent.setup().click(checkbox)
    await waitFor(() => expect(screen.getByRole('checkbox', { name: `${benefit.title} (${name})` })).toBeChecked())
    expect(screen.getByRole('progressbar', { name: new RegExp(`^Tiến độ quyền lợi ${name}: 1/`) })).toBeInTheDocument()
    expect((await api.sponsors.benefits({ sponsorshipId: lead.id })).find((b) => b.id === benefit.id)?.done).toBe(true)
  })

  it('shows empty states for an event without sponsors', async () => {
    const event = await api.events.create({ name: 'Sự kiện mới', venue: 'HN', startAt: at('2031-06-10', '08:00'), endAt: at('2031-06-10', '17:00'), capacity: 50 })
    renderApp({ route: '/sponsors', user: demoUser('organizer'), eventId: event.id })
    expect(await screen.findByText('Chưa có nhà tài trợ')).toBeInTheDocument()
    expect(screen.getByText('Chưa có quyền lợi')).toBeInTheDocument()
  })
})

describe('sponsor portal', () => {
  it('shows only the package, benefits and visits of the signed-in sponsor', async () => {
    const me = demoUser('sponsor')
    const sponsors = await api.sponsors.list({})
    const mine = sponsors.find((s) => s.id === me.sponsorId)!
    const others = sponsors.filter((s) => s.id !== me.sponsorId)
    const own = (await api.sponsors.sponsorships({ eventId: 'e1', sponsorId: me.sponsorId }))[0]!
    const visits = await api.sponsors.boothVisits({ sponsorId: me.sponsorId })
    expect(others.length).toBeGreaterThan(0)
    renderApp({ route: '/sponsors', user: me })
    const packages = await screen.findByRole('list', { name: 'Gói tài trợ của tôi' })
    expect(within(packages).getByText(mine.name)).toBeInTheDocument()
    expect(within(packages).getByText(formatVnd(own.amount))).toBeInTheDocument()
    expect(within(packages).getByText('Kim cương')).toBeInTheDocument()
    expect(within(packages).getByText(/Đã thanh toán/)).toBeInTheDocument()
    expect(await screen.findByText('Tổng lượt ghé')).toBeInTheDocument()
    expect(screen.getByText(String(visits.length), { selector: 'p' })).toBeInTheDocument()
    for (const other of others) expect(screen.queryByText(other.name)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Chuyển giai đoạn/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: new RegExp(`^Tiến độ quyền lợi ${mine.name}`) })).toBeInTheDocument()
  })

  it('downloads a CSV report with visits per hour and the benefits', async () => {
    const me = demoUser('sponsor')
    const visits = await api.sponsors.boothVisits({ sponsorId: me.sponsorId })
    const benefits = await api.sponsors.benefits({ sponsorId: me.sponsorId })
    let blob: Blob | undefined
    Object.assign(URL, {
      createObjectURL: vi.fn((b: Blob) => {
        blob = b
        return 'blob:test'
      }),
      revokeObjectURL: vi.fn(),
    })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    renderApp({ route: '/sponsors', user: me })
    await userEvent.setup().click(await screen.findByRole('button', { name: /Tải báo cáo/ }))
    expect(click).toHaveBeenCalledTimes(1)
    const bytes = new Uint8Array(await readBlob(blob))
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf])
    const rows = parseCsv(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes))
    expect(rows[0]).toEqual(['Giờ', 'Lượt ghé'])
    for (const h of visitsByHour(visits)) expect(rows).toContainEqual([h.label, String(h.visits)])
    expect(rows).toContainEqual(['Tổng', String(visits.length)])
    for (const b of benefits) expect(rows).toContainEqual([b.title, b.done ? 'Đã thực hiện' : 'Chưa thực hiện'])
  })

  it('shows empty states for a sponsor without a package in the event', async () => {
    renderApp({ route: '/sponsors', user: demoUser('sponsor'), eventId: 'e2' })
    expect(await screen.findByText('Bạn chưa có gói tài trợ')).toBeInTheDocument()
    expect(screen.getByText('Chưa có quyền lợi')).toBeInTheDocument()
  })
})
