import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Api } from '../types'
import { createHttpApi } from './index'

const BASE = 'http://api.test/api/v1'

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>
let api: Api

function respond(status: number, body?: unknown): void {
  fetchMock.mockResolvedValueOnce(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

/** Method, URL and parsed JSON body of the n-th fetch call. */
function call(n = 0): { method?: string; url: string; body: unknown } {
  const [url, init] = fetchMock.mock.calls[n]!
  return { method: init?.method, url: String(url), body: init?.body ? JSON.parse(String(init.body)) : undefined }
}

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', fetchMock)
  api = createHttpApi(BASE, () => 'tok', () => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('createHttpApi mapping', () => {
  it('orders.purchase posts the input (no actorId) and returns {order, tickets}', async () => {
    const result = { order: { id: 'ord-1', total: 80 }, tickets: [{ id: 'tk-1' }] }
    respond(200, result)
    const input = { eventId: 'e1', attendeeId: 'att-demo', items: [{ ticketTypeId: 'tt', qty: 1 }], discountCode: 'TECH20' }

    await expect(api.orders.purchase(input, 'u-attendee')).resolves.toEqual(result)

    expect(call()).toEqual({ method: 'POST', url: `${BASE}/orders/purchase`, body: input })
  })

  it('checkins.checkIn resolves an ok:false result instead of rejecting', async () => {
    respond(200, { ok: false, reason: 'already_used' })
    const input = { code: 'VTS-DEMO-01', eventId: 'e1', method: 'qr', gate: 'Cổng A', staffId: 'st-e1-01' } as const

    await expect(api.checkins.checkIn(input)).resolves.toEqual({ ok: false, reason: 'already_used' })

    expect(call()).toEqual({ method: 'POST', url: `${BASE}/checkins`, body: input })
  })

  it('iot.ingestReadings posts readings without zoneId and resolves on 204', async () => {
    respond(204)
    const at = '2026-11-25T03:00:00.000Z'

    await expect(
      api.iot.ingestReadings([{ deviceId: 'd1', zoneId: 'z1', at, people: 5 }, { deviceId: 'd2', zoneId: 'z1', at, temperature: 30 }]),
    ).resolves.toBeUndefined()

    expect(call()).toEqual({
      method: 'POST',
      url: `${BASE}/readings`,
      body: [{ deviceId: 'd1', at, people: 5 }, { deviceId: 'd2', at, temperature: 30 }],
    })
  })

  it('attendees.importMany posts the rows as a JSON array under the event', async () => {
    respond(201, [{ id: 'att-new' }])
    const rows = [{ fullName: 'Nguyễn A', email: 'a@example.vn' }]

    await api.attendees.importMany('e1', rows, 'u-organizer')

    expect(call()).toEqual({ method: 'POST', url: `${BASE}/events/e1/attendees/import`, body: rows })
  })

  it('list params become query params, undefined ones are skipped', async () => {
    respond(200, [])

    await api.tickets.list({ eventId: 'e1', attendeeId: undefined, status: 'valid' })

    expect(call()).toMatchObject({ method: 'GET', url: `${BASE}/tickets?eventId=e1&status=valid` })
  })

  it('ai.chat posts {eventId, question} and unwraps the answer', async () => {
    respond(200, { answer: 'Tổng thu hiện tại: 1 ₫' })

    await expect(api.ai.chat('e1', 'doanh thu')).resolves.toBe('Tổng thu hiện tại: 1 ₫')

    expect(call()).toEqual({ method: 'POST', url: `${BASE}/ai/chat`, body: { eventId: 'e1', question: 'doanh thu' } })
  })

  it('PATCH mutations send only the changed field and encode path ids', async () => {
    respond(200, {})
    respond(200, {})

    await api.vendors.updateDelivery('vd/1', 'delivered')
    await api.sponsors.toggleBenefit('b-1', true)

    expect(call(0)).toEqual({ method: 'PATCH', url: `${BASE}/vendor-deliveries/vd%2F1/status`, body: { status: 'delivered' } })
    expect(call(1)).toEqual({ method: 'PATCH', url: `${BASE}/sponsor-benefits/b-1`, body: { done: true } })
  })
})
