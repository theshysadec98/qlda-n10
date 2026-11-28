import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, resetDemoData } from '@/api'
import { CHECKIN_REASON_LABEL } from '@/lib/domain/checkin'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'

type OnDecode = (text: string) => void
const scanner = vi.hoisted(() => ({
  start: (_config: unknown, _opts: unknown, _onDecode: (text: string) => void): Promise<void> => Promise.resolve(),
  stop: vi.fn((): Promise<void> => Promise.resolve()),
}))

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class {
    start(config: unknown, opts: unknown, onDecode: OnDecode) {
      return scanner.start(config, opts, onDecode)
    }
    stop() {
      return scanner.stop()
    }
    clear() {}
  },
}))

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
  scanner.start = () => Promise.resolve()
  scanner.stop.mockClear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

async function openManual() {
  const user = userEvent.setup()
  await user.click(await screen.findByRole('tab', { name: 'Nhập mã' }))
  return user
}

const result = () => screen.findByTestId('checkin-result')

describe('checkin – manual', () => {
  it('turns green for VTS-DEMO-01 and red "Vé đã được check-in" the second time', async () => {
    const demo = (await api.tickets.list({ eventId: 'e1' })).find((t) => t.code === 'VTS-DEMO-01')!
    const attendee = await api.attendees.get(demo.attendeeId)
    renderApp({ route: '/checkin', user: demoUser('staff') })
    const user = await openManual()

    await user.type(screen.getByLabelText('Mã vé'), 'vts-demo-01{Enter}')
    const ok = await result()
    expect(ok).toHaveAttribute('data-result', 'ok')
    expect(ok).toHaveTextContent(attendee.fullName)
    expect(ok).toHaveTextContent('Check-in thành công')

    await user.type(screen.getByLabelText('Mã vé'), 'VTS-DEMO-01{Enter}')
    await waitFor(() => expect(screen.getByTestId('checkin-result')).toHaveAttribute('data-result', 'fail'))
    const fail = screen.getByTestId('checkin-result')
    expect(fail).toHaveTextContent(CHECKIN_REASON_LABEL.already_used)
    expect(fail).toHaveTextContent(/Đã check-in lúc \d{2}:\d{2} tại Cổng A/)
    expect(screen.getByRole('tab', { name: 'Nhập mã', selected: true })).toBeInTheDocument()
  })

  it('shows "Không tìm thấy vé" for an arbitrary code', async () => {
    renderApp({ route: '/checkin', user: demoUser('staff') })
    const user = await openManual()
    await user.type(screen.getByLabelText('Mã vé'), 'abc{Enter}')
    expect(await result()).toHaveTextContent(CHECKIN_REASON_LABEL.not_found)
  })

  it('asks for a code when the input is empty', async () => {
    renderApp({ route: '/checkin', user: demoUser('staff') })
    const user = await openManual()
    await user.click(screen.getByRole('button', { name: 'Check-in' }))
    expect(await result()).toHaveTextContent(CHECKIN_REASON_LABEL.empty)
  })

  it('reports a ticket of another event and a cancelled ticket without crashing', async () => {
    const [foreign] = await api.tickets.list({ eventId: 'e2' })
    const cancelled = (await api.tickets.list({ eventId: 'e1' })).find((t) => t.status === 'cancelled')!
    renderApp({ route: '/checkin', user: demoUser('staff') })
    const user = await openManual()
    await user.type(screen.getByLabelText('Mã vé'), `${foreign!.code}{Enter}`)
    expect(await result()).toHaveTextContent(CHECKIN_REASON_LABEL.wrong_event)
    await user.type(screen.getByLabelText('Mã vé'), `${cancelled.code}{Enter}`)
    await waitFor(() => expect(screen.getByTestId('checkin-result')).toHaveTextContent(CHECKIN_REASON_LABEL.cancelled))
  })

  it('updates the counter and recent list after a check-in, and organizers see the same screen', async () => {
    const tickets = await api.tickets.list({ eventId: 'e1' })
    const active = tickets.filter((t) => t.status !== 'cancelled')
    const before = active.filter((t) => t.status === 'used').length
    renderApp({ route: '/checkin', user: demoUser('organizer') })
    const counter = await screen.findByTestId('checkin-counter')
    expect(counter).toHaveTextContent(`Đã check-in ${before} / ${active.length}`)
    expect(counter).toHaveTextContent(`${Math.round((before / active.length) * 100)}%`)
    const user = await openManual()
    await user.type(screen.getByLabelText('Mã vé'), 'VTS-DEMO-01{Enter}')
    await waitFor(() => expect(screen.getByTestId('checkin-counter')).toHaveTextContent(`Đã check-in ${before + 1} / ${active.length}`))
    const recent = screen.getByRole('list', { name: 'Lượt check-in gần đây' })
    expect(within(recent).getAllByRole('listitem').length).toBeLessThanOrEqual(10)
    expect(within(recent).getAllByRole('listitem')[0]).toHaveTextContent('Cổng A')
  })

  it('remembers the chosen gate and uses it for the check-in', async () => {
    renderApp({ route: '/checkin', user: demoUser('staff') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('radio', { name: 'Cổng VIP' }))
    expect(localStorage.getItem('smartevent.checkin.gate')).toBe('Cổng VIP')
    await user.click(screen.getByRole('tab', { name: 'Nhập mã' }))
    await user.type(screen.getByLabelText('Mã vé'), 'VTS-DEMO-01{Enter}')
    expect(await result()).toHaveTextContent('Cổng VIP')
    const checkIns = await api.checkins.list({ eventId: 'e1' })
    expect(checkIns.find((c) => c.ticketId === 'tk-demo')?.gate).toBe('Cổng VIP')
  })

  it('shows an EmptyState when nobody has checked in yet', async () => {
    vi.spyOn(api.checkins, 'list').mockResolvedValue([])
    renderApp({ route: '/checkin', user: demoUser('staff') })
    expect(await screen.findByText('Chưa có lượt check-in nào')).toBeInTheDocument()
  })
})

describe('checkin – QR', () => {
  it('shows camera guidance when the scanner cannot start, and the other tabs still work', async () => {
    scanner.start = () => Promise.reject(new Error('Permission denied'))
    renderApp({ route: '/checkin', user: demoUser('staff') })
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Không truy cập được camera')
    const user = userEvent.setup()
    await user.click(within(alert).getByRole('button', { name: 'Nhập mã' }))
    expect(screen.getByRole('tab', { name: 'Nhập mã', selected: true })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Mã vé'), 'VTS-DEMO-01{Enter}')
    expect(await result()).toHaveAttribute('data-result', 'ok')
  })

  it('handles a scanner that throws synchronously', async () => {
    scanner.start = () => {
      throw new Error('NotSupportedError')
    }
    renderApp({ route: '/checkin', user: demoUser('staff') })
    expect(await screen.findByRole('alert')).toHaveTextContent('Không truy cập được camera')
  })

  it('submits a decoded QR once even when the camera reads it repeatedly', async () => {
    let decode: OnDecode | null = null
    scanner.start = (_c, _o, onDecode) => {
      decode = onDecode
      return Promise.resolve()
    }
    const spy = vi.spyOn(api.checkins, 'checkIn')
    renderApp({ route: '/checkin', user: demoUser('staff') })
    await waitFor(() => expect(decode).not.toBeNull())
    const read = decode as unknown as OnDecode
    read('VTS-DEMO-01')
    read('VTS-DEMO-01')
    expect(await result()).toHaveAttribute('data-result', 'ok')
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0]?.[0]).toMatchObject({ code: 'VTS-DEMO-01', method: 'qr' })
  })

  it('uses the gate chosen after the scanner started', async () => {
    let decode: OnDecode | null = null
    scanner.start = (_c, _o, onDecode) => {
      decode = onDecode
      return Promise.resolve()
    }
    const spy = vi.spyOn(api.checkins, 'checkIn')
    renderApp({ route: '/checkin', user: demoUser('staff') })
    await waitFor(() => expect(decode).not.toBeNull())
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Cổng B' }))
    ;(decode as unknown as OnDecode)('VTS-DEMO-01')
    expect(await result()).toHaveAttribute('data-result', 'ok')
    expect(spy.mock.calls[0]?.[0]).toMatchObject({ gate: 'Cổng B' })
  })

  it('ignores a re-read of the code whose result is showing', async () => {
    let decode: OnDecode | null = null
    scanner.start = (_c, _o, onDecode) => {
      decode = onDecode
      return Promise.resolve()
    }
    const spy = vi.spyOn(api.checkins, 'checkIn')
    renderApp({ route: '/checkin', user: demoUser('staff') })
    await waitFor(() => expect(decode).not.toBeNull())
    const read = decode as unknown as OnDecode
    read('VTS-DEMO-01')
    await result()
    read('vts-demo-01')
    await new Promise((r) => setTimeout(r, 20))
    expect(spy).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('checkin-result')).toHaveAttribute('data-result', 'ok')
  })

  it('stops the scanner when leaving the QR tab', async () => {
    renderApp({ route: '/checkin', user: demoUser('staff') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: 'Nhập mã' }))
    await waitFor(() => expect(scanner.stop).toHaveBeenCalled())
  })
})

describe('checkin – NFC', () => {
  it('taps a sample card and checks in with method nfc', async () => {
    const demo = (await api.tickets.list({ eventId: 'e1' })).find((t) => t.code === 'VTS-DEMO-01')!
    const attendee = await api.attendees.get(demo.attendeeId)
    const spy = vi.spyOn(api.checkins, 'checkIn')
    renderApp({ route: '/checkin', user: demoUser('staff') })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: 'Chạm NFC' }))
    expect(screen.getAllByText('Mô phỏng').length).toBeGreaterThan(0)
    await user.selectOptions(screen.getByLabelText('Thẻ NFC mẫu'), demo.id)
    expect(screen.getByRole('option', { name: new RegExp(`${attendee.fullName}.*NFC-DEMO0001`) })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Chạm thẻ' }))
    const ok = await result()
    expect(ok).toHaveAttribute('data-result', 'ok')
    expect(ok).toHaveTextContent(attendee.fullName)
    expect(spy.mock.calls[0]?.[0]).toMatchObject({ code: 'VTS-DEMO-01', method: 'nfc' })
  })
})
