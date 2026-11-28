import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'

// With the whole suite running in parallel, the first render of a lazy page (a cold dynamic import) can
// exceed Testing Library's default 1s async timeout; a generous bound only slows genuine failures.
configure({ asyncUtilTimeout: 5000 })

// jsdom has no ResizeObserver; Radix form controls (Checkbox inside a <form>) need one.
globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
