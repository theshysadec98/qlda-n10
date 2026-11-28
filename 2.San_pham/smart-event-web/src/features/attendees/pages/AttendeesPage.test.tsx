import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { parseCsv } from '@/lib/csv'
import { SEGMENT } from '../statusMaps'

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

afterEach(() => {
  vi.restoreAllMocks()
})

const EVENT = { eventId: 'e1' }
const SEARCH = 'Tìm theo tên, email, công ty…'

/** Body rows of the (single) attendee table. */
function bodyRows(): HTMLElement[] {
  return within(screen.getByRole('table')).getAllByRole('row').slice(1)
}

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

describe('attendees page', () => {
  it('is organizer-only: an attendee cannot open it', async () => {
    renderApp({ route: '/attendees', user: demoUser('attendee') })
    expect(await screen.findByText('Không có quyền truy cập')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nhập CSV' })).not.toBeInTheDocument()
  })

  it('filters by segment and by ticket status', async () => {
    // Two press attendees without any ticket: the only "press + Chưa có vé" rows (seeded attendees all hold a ticket).
    await api.attendees.importMany('e1', [
      { fullName: 'Báo Chí Một', email: 'bc1@example.com', segment: 'press' },
      { fullName: 'Báo Chí Hai', email: 'bc2@example.com', segment: 'press' },
    ])
    renderApp({ route: '/attendees', user: demoUser('organizer') })
    const user = userEvent.setup()
    await screen.findByRole('table')

    await user.selectOptions(screen.getByLabelText('Lọc theo phân khúc'), 'press')
    for (const row of bodyRows()) expect(within(row).getByText(SEGMENT.press.label)).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Lọc theo trạng thái vé'), 'none')
    expect(bodyRows().map((r) => within(r).getAllByRole('cell')[0]?.textContent).sort()).toEqual(['Báo Chí Hai', 'Báo Chí Một'])
    for (const row of bodyRows()) expect(within(row).getByText('Chưa có vé')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Lọc theo phân khúc'), 'standard')
    expect(await screen.findByText('Không có người khớp bộ lọc')).toBeInTheDocument()
  })

  it('shows an empty state in each sheet section for an attendee without tickets, orders or check-ins', async () => {
    await api.attendees.importMany('e1', [{ fullName: 'Người Chưa Mua Vé', email: 'chuamua@example.com' }])
    renderApp({ route: '/attendees', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText(SEARCH), 'Người Chưa Mua Vé')
    await user.click(await screen.findByRole('button', { name: 'Người Chưa Mua Vé' }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByText('Vé (0)')).toBeInTheDocument()
    expect(within(sheet).getByText('Chưa có vé.')).toBeInTheDocument()
    expect(within(sheet).getByText('Chưa có đơn hàng.')).toBeInTheDocument()
    expect(within(sheet).getByText('Chưa check-in.')).toBeInTheDocument()
    expect(within(sheet).getByText('0 phiên')).toBeInTheDocument()
  })

  it('opens a detail sheet with tickets, orders, schedule count and check-ins', async () => {
    const demo = await api.attendees.get('att-demo')
    const tickets = await api.tickets.list({ ...EVENT, attendeeId: 'att-demo' })
    renderApp({ route: '/attendees', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText(SEARCH), demo.fullName)
    await user.click(await screen.findByRole('button', { name: demo.fullName }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByText(demo.email)).toBeInTheDocument()
    expect(within(sheet).getByText(`${demo.scheduleSessionIds.length} phiên`)).toBeInTheDocument()
    expect(within(sheet).getByText(`Vé (${tickets.length})`)).toBeInTheDocument()
    for (const t of tickets) expect(within(sheet).getByText(t.code)).toBeInTheDocument()
    expect(within(sheet).getByText('Đơn hàng (1)')).toBeInTheDocument()
    expect(within(sheet).getByText('Check-in (0)')).toBeInTheDocument()
  })

  it('exports a real UTF-8 CSV (with BOM) built from the shown data', async () => {
    const attendees = await api.attendees.list(EVENT)
    let blob: Blob | undefined
    Object.assign(URL, {
      createObjectURL: vi.fn((b: Blob) => {
        blob = b
        return 'blob:test'
      }),
      revokeObjectURL: vi.fn(),
    })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    renderApp({ route: '/attendees', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Xuất CSV' }))
    expect(click).toHaveBeenCalledTimes(1)
    expect(blob?.type).toContain('text/csv')
    const bytes = new Uint8Array(await readBlob(blob))
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf])
    const parsed = parseCsv(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes))
    expect(parsed).toHaveLength(attendees.length + 1)
    expect(parsed[0]?.[0]).toBe('Họ tên')
    expect(parsed.slice(1).map((r) => r[1]).sort()).toEqual(attendees.map((a) => a.email).sort())
  })

  it('imports a CSV: previews valid and invalid rows separately, then adds the valid ones', async () => {
    const before = (await api.attendees.list(EVENT)).length
    const csv = [
      'Họ tên,Email,Số điện thoại,Công ty,Phân khúc',
      'Phạm Nhập Một,nhap1@example.com,0911111111,ACME,VIP',
      'Phạm Nhập Hai,nhap2@example.com,,,',
      ',thieu-ten@example.com,,,',
      'Phạm Lỗi Email,khong-hop-le,,,',
    ].join('\r\n')
    renderApp({ route: '/attendees', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Nhập CSV' }))
    const dialog = await screen.findByRole('dialog')
    await user.upload(within(dialog).getByLabelText('Tệp CSV'), new File([csv], 'ds.csv', { type: 'text/csv' }))

    expect(await within(dialog).findByText('2 dòng hợp lệ')).toBeInTheDocument()
    expect(within(dialog).getByText('2 dòng lỗi')).toBeInTheDocument()
    const bad = within(dialog).getAllByTestId('import-row-error')
    expect(bad).toHaveLength(2)
    expect(bad[0]).toHaveTextContent('Thiếu họ tên')
    expect(bad[1]).toHaveTextContent('Email không hợp lệ')

    await user.click(within(dialog).getByRole('button', { name: 'Nhập 2 người' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const after = await api.attendees.list(EVENT)
    expect(after).toHaveLength(before + 2)
    expect(after.find((a) => a.email === 'nhap1@example.com')).toMatchObject({ segment: 'vip', company: 'ACME' })
    expect(after.find((a) => a.email === 'nhap2@example.com')).toMatchObject({ segment: 'standard' })
    await user.type(screen.getByLabelText(SEARCH), 'Phạm Nhập Một')
    expect(await screen.findByRole('button', { name: 'Phạm Nhập Một' })).toBeInTheDocument()
  })

  it('reports a file without the required columns and disables the import button', async () => {
    renderApp({ route: '/attendees', user: demoUser('organizer') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Nhập CSV' }))
    const dialog = await screen.findByRole('dialog')
    await user.upload(within(dialog).getByLabelText('Tệp CSV'), new File(['a,b\n1,2'], 'x.csv', { type: 'text/csv' }))
    expect(await within(dialog).findByText(/Thiếu cột bắt buộc/)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Nhập 0 người' })).toBeDisabled()
  })

  it('shows an EmptyState without attendees', async () => {
    vi.spyOn(api.attendees, 'list').mockResolvedValue([])
    renderApp({ route: '/attendees', user: demoUser('organizer') })
    expect(await screen.findByText('Chưa có người tham dự')).toBeInTheDocument()
  })
})
