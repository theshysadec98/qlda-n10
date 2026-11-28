/** Seeded pseudo-random generator (mulberry32) so seed data is reproducible. */
export function createRng(seed: number) {
  let state = seed >>> 0
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  /** Integer in [min, max], both inclusive. */
  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1))
  /** Random element of a non-empty array. */
  const pick = <T>(arr: readonly T[]): T => {
    const item = arr[int(0, arr.length - 1)]
    if (item === undefined) throw new Error('pick() on empty array')
    return item
  }
  return { next, int, pick }
}

export type Rng = ReturnType<typeof createRng>
