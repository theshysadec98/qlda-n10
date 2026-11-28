import { QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { api, qk, resetDemoData } from '@/api'
import { AppProviders } from '@/app/providers'

beforeEach(() => {
  localStorage.clear()
  resetDemoData()
})

function setup() {
  const queryClient = new QueryClient()
  queryClient.setQueryData(qk.events.list(), [])
  queryClient.setQueryData(qk.iot.readings({ eventId: 'e1' }), [])
  queryClient.setQueryData(qk.ai.staffing('e1'), [])
  render(<AppProviders queryClient={queryClient}>{null}</AppProviders>)
  const stale = (key: readonly unknown[]) => queryClient.getQueryState(key)?.isInvalidated
  return { stale }
}

describe('AppProviders data-change refresh', () => {
  it('an iot-scoped save only invalidates iot queries and AI staffing', async () => {
    const { stale } = setup()
    await api.iot.ingestReadings([{ deviceId: 'dev-e1-01', zoneId: 'z-e1-01', at: new Date().toISOString(), people: 5 }])
    expect(stale(qk.iot.readings({ eventId: 'e1' }))).toBe(true)
    expect(stale(qk.ai.staffing('e1'))).toBe(true)
    expect(stale(qk.events.list())).toBe(false)
  })

  it('any other save invalidates every query', () => {
    const { stale } = setup()
    resetDemoData()
    expect(stale(qk.iot.readings({ eventId: 'e1' }))).toBe(true)
    expect(stale(qk.events.list())).toBe(true)
  })
})
