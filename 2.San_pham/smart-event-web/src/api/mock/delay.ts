const MIN_MS = 150
const MAX_MS = 400

/** Runs `fn` after a simulated network delay (150-400 ms; none in tests). A throw becomes a rejection. */
export function withLatency<T>(fn: () => T): Promise<T> {
  const ms = import.meta.env.MODE === 'test' ? 0 : MIN_MS + Math.random() * (MAX_MS - MIN_MS)
  return new Promise<T>((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(fn())
      } catch (e) {
        reject(e instanceof Error ? e : new Error(String(e)))
      }
    }, ms)
  })
}
