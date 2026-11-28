import { demoUser } from '@/test/fixtures'
import { DEFAULT_EVENT_ID, useSession } from './session'

const KEY = 'smartevent.session'

function stored(state: unknown): void {
  localStorage.setItem(KEY, JSON.stringify({ state, version: 1 }))
}

beforeEach(() => {
  localStorage.clear()
  useSession.setState({ user: null, eventId: DEFAULT_EVENT_ID })
})

describe('session rehydration', () => {
  it('restores a valid persisted user and event', async () => {
    stored({ user: demoUser('staff'), eventId: 'e2' })
    await useSession.persist.rehydrate()
    expect(useSession.getState().user?.role).toBe('staff')
    expect(useSession.getState().eventId).toBe('e2')
  })

  it('drops a user with an unknown role instead of crashing later', async () => {
    stored({ user: { ...demoUser('staff'), role: 'hacker' }, eventId: 'e2' })
    await useSession.persist.rehydrate()
    expect(useSession.getState().user).toBeNull()
    expect(useSession.getState().eventId).toBe('e2')
  })

  it('drops a user that is not an object', async () => {
    stored({ user: 'admin', eventId: 'e1' })
    await useSession.persist.rehydrate()
    expect(useSession.getState().user).toBeNull()
  })
})
