import { describe, expect, it } from 'vitest'
import { createHttpAuth } from '../auth'
import { createHttpApi } from '../http'
import { createHttpClient } from '../http/client'
import { mockApi } from '../mock'
import { resetDb } from '../mock/store'
import type { Api } from '../types'

/**
 * One scenario suite, two implementations of {@link Api}: the in-browser mock (always) and the Spring Boot backend
 * over HTTP when `CONTRACT_API_URL` is set (e.g. `http://localhost:8080/api/v1`, backend running with the `dev`
 * profile). Each role logs in through `POST /auth/demo-login`; the backend is reset first (`POST /system/reset`).
 */
type DemoRole = 'organizer' | 'attendee' | 'staff' | 'vendor'

interface Target {
  name: string
  /** Server-side scoping: a scoped role's ids come from its token, whatever ids it passes. */
  enforcesScope: boolean
  reset(): Promise<void>
  as(role: DemoRole): Promise<Api>
}

const mockTarget: Target = {
  name: 'mock',
  enforcesScope: false,
  reset: async () => {
    resetDb()
  },
  as: async () => mockApi,
}

function httpTarget(baseUrl: string): Target {
  const auth = createHttpAuth(baseUrl)
  const tokens = new Map<DemoRole, string>()
  const tokenOf = async (role: DemoRole): Promise<string> => {
    let token = tokens.get(role)
    if (!token) {
      const login = await auth.login(`u-${role}`)
      token = login.token ?? ''
      tokens.set(role, token)
    }
    return token
  }
  const unexpected401 = () => {
    throw new Error('Unexpected 401 from the backend')
  }
  return {
    name: `http ${baseUrl}`,
    enforcesScope: true,
    reset: async () => {
      const token = await tokenOf('organizer')
      await createHttpClient({ baseUrl, getToken: () => token, onUnauthorized: unexpected401 }).post('/system/reset')
    },
    as: async (role) => {
      const token = await tokenOf(role)
      return createHttpApi(baseUrl, () => token, unexpected401)
    },
  }
}

const contractUrl = import.meta.env.CONTRACT_API_URL
const targets: Target[] = [mockTarget]
if (contractUrl) {
  targets.push(httpTarget(contractUrl))
} else {
  console.info('[contract] CONTRACT_API_URL not set: http contract run skipped (mock only).')
}

describe.each(targets)('Api contract – $name', (target) => {
  // Scenarios run in order on one freshly reset dataset; each touches different rows.
  it('resets the demo data', async () => {
    await target.reset()
  })

  it('purchase with TECH20 takes 20% off the total and issues valid tickets', async () => {
    const api = await target.as('attendee')
    const type = (await api.tickets.ticketTypes({ eventId: 'e1' })).find((t) => t.id === 'tt-e1-std')
    expect(type).toBeDefined()

    const { order, tickets } = await api.orders.purchase({
      eventId: 'e1',
      attendeeId: 'att-demo',
      items: [{ ticketTypeId: 'tt-e1-std', qty: 2 }],
      discountCode: 'TECH20',
    })

    expect(order.total).toBe(Math.round(type!.price * 2 * 0.8))
    expect(order.discountCode).toBe('TECH20')
    expect(order.status).toBe('paid')
    expect(tickets).toHaveLength(2)
    expect(tickets.every((t) => t.status === 'valid' && t.attendeeId === 'att-demo')).toBe(true)
  })

  it('check-in VTS-DEMO-01 twice: ok, then already_used', async () => {
    const api = await target.as('staff')
    const input = { code: 'VTS-DEMO-01', eventId: 'e1', method: 'qr', gate: 'Cổng A', staffId: 'st-e1-01' } as const

    const first = await api.checkins.checkIn(input)
    const second = await api.checkins.checkIn(input)

    expect(first.ok).toBe(true)
    expect(first.checkIn?.ticketId).toBe('tk-demo')
    expect(second).toMatchObject({ ok: false, reason: 'already_used' })
  })

  it('a vendor sees only its own contracts', async () => {
    const api = await target.as('vendor')

    const own = await api.vendors.contracts({ vendorId: 'v-01' })

    expect(own.length).toBeGreaterThan(0)
    expect(own.every((c) => c.vendorId === 'v-01')).toBe(true)
    if (target.enforcesScope) {
      // Asking for another vendor's contracts still returns only its own (scope from the token).
      const other = await api.vendors.contracts({ vendorId: 'v-02' })
      expect(other.map((c) => c.id).sort()).toEqual(own.map((c) => c.id).sort())
    }
  })

  it('the assistant answers "doanh thu" with the current total income', async () => {
    const api = await target.as('organizer')

    const answer = await api.ai.chat('e1', 'doanh thu')

    expect(answer).toContain('Tổng thu hiện tại')
  })
})
