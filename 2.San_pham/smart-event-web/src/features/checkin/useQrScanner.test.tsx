import { act, renderHook } from '@testing-library/react'
import type { Mock } from 'vitest'
import { useQrScanner } from './useQrScanner'

interface Fake {
  id: string
  startDeferred: { resolve: () => void; reject: (e: Error) => void }
  stop: Mock<() => Promise<void>>
  clear: Mock<() => void>
  stopDeferred: { resolve: () => void }
  elementPresentAtClear?: boolean
}
const h = vi.hoisted(() => ({ instances: [] as Fake[], startCalls: 0 }))

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class {
    fake: Fake
    constructor(id: string) {
      const fake = { id } as Fake
      fake.stop = vi.fn(() => new Promise<void>((resolve) => { fake.stopDeferred = { resolve } }))
      fake.clear = vi.fn(() => { fake.elementPresentAtClear = document.getElementById(id) !== null })
      this.fake = fake
      h.instances.push(fake)
    }
    start() {
      h.startCalls++
      return new Promise<void>((resolve, reject) => { this.fake.startDeferred = { resolve, reject } })
    }
    stop() { return this.fake.stop() }
    clear() { this.fake.clear() }
  },
}))

const flush = () => act(() => new Promise<void>((r) => setTimeout(r, 0)))

function mount() {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const hostRef = { current: host }
  return { host, ...renderHook(() => useQrScanner(hostRef, () => undefined)) }
}

beforeEach(() => {
  h.instances.length = 0
  h.startCalls = 0
})

describe('useQrScanner lifecycle', () => {
  it('unmount before start resolves stops exactly once, without surfacing an error', async () => {
    const { unmount, result } = mount()
    await flush()
    unmount()
    const [first] = h.instances
    first!.startDeferred.resolve()
    await flush()
    first!.stopDeferred.resolve()
    await flush()
    expect(first!.stop).toHaveBeenCalledTimes(1)
    expect(first!.clear).toHaveBeenCalledTimes(1)
    expect(result.current.error).toBeNull()
  })

  it('does not report an error when start rejects after unmount', async () => {
    const { unmount, result } = mount()
    await flush()
    unmount()
    h.instances[0]!.startDeferred.reject(new Error('late'))
    await flush()
    expect(result.current.error).toBeNull()
    expect(h.instances[0]!.stop).not.toHaveBeenCalled()
  })

  it('a remount waits for the old teardown and uses its own element, so the old clear cannot wipe it', async () => {
    const first = mount()
    await flush()
    h.instances[0]!.startDeferred.resolve()
    await flush()
    first.unmount() // old stop is now pending
    const second = mount()
    await flush()
    expect(h.startCalls).toBe(1) // new start is held back by the old teardown
    h.instances[0]!.stopDeferred.resolve()
    await flush()
    expect(h.startCalls).toBe(2)
    const [old, fresh] = h.instances as [Fake, Fake]
    expect(old.id).not.toBe(fresh.id)
    expect(second.host.querySelector(`#${fresh.id}`)).not.toBeNull()
    expect(old.clear).toHaveBeenCalledTimes(1)
    expect(document.getElementById(fresh.id)).not.toBeNull()
    fresh.startDeferred.resolve()
    await flush()
    second.unmount()
    await flush()
    fresh.stopDeferred.resolve()
    await flush()
    expect(fresh.stop).toHaveBeenCalledTimes(1)
  })
})
