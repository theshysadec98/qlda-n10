/**
 * Shared plumbing for the demo-flow script: build + preview server, step bookkeeping, assertions that fail
 * with the step name, screenshots, and login/event helpers.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const DEFAULT_OUT = path.resolve(WEB, '../../tools/screenshots')
export const PORT = 4317
export const BASE = `http://localhost:${PORT}`
export const DESKTOP = { width: 1440, height: 900 }
export const MOBILE = { width: 375, height: 812 }
const VITE_BIN = path.join(WEB, 'node_modules/vite/bin/vite.js')

/** Failure with the demo step it belongs to, printed without a stack trace. */
export class DemoError extends Error {}

/** Mutable run state: the current step (for messages), the screenshot directory and per-step durations. */
export const run = { step: '', out: DEFAULT_OUT, timings: [] }

export function log(message) {
  console.log(`[demo] ${message}`)
}

/** Throws a {@link DemoError} prefixed with the current step. */
export function fail(message) {
  throw new DemoError(`[${run.step}] ${message}`)
}

export async function step(name, fn) {
  run.step = name
  log(`— ${name}`)
  const started = Date.now()
  await fn()
  const seconds = (Date.now() - started) / 1000
  run.timings.push({ name, seconds })
  log(`  ✓ ${name} (${seconds.toFixed(1)} s)`)
}

/** Marker written into dist/ by {@link build}: the API mode the bundle was built for. */
const API_MODE_MARKER = path.join(WEB, 'dist', '.api-mode')

/**
 * `npm run build` for `mode` (`VITE_API_MODE`); `env` adds other build-time variables. Records the mode in
 * dist/.api-mode so a later `--no-build` run can check it (vite empties dist/ on every build).
 */
export function build(mode, env = {}) {
  log(`npm run build (VITE_API_MODE=${mode}) …`)
  const result = spawnSync('npm run build', {
    cwd: WEB,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, ...env, VITE_API_MODE: mode },
  })
  if (result.status !== 0) throw new DemoError('npm run build failed')
  writeFileSync(API_MODE_MARKER, mode)
}

/** For `--no-build`: fails unless dist/ was built by this script for `mode`. */
export function assertBuiltMode(mode) {
  const built = existsSync(API_MODE_MARKER)
    ? readFileSync(API_MODE_MARKER, 'utf8').trim()
    : undefined
  if (built !== mode) {
    throw new DemoError(
      `--no-build: dist/ was built for ${built ? `--api ${built}` : 'an unknown mode'}, not --api ${mode}; run without --no-build`,
    )
  }
}

/** Starts `vite preview` on {@link PORT} and resolves once it answers; the caller kills the returned child. */
export async function startPreview() {
  const child = spawn(
    process.execPath,
    [VITE_BIN, 'preview', '--port', String(PORT), '--strictPort'],
    {
      cwd: WEB,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  let output = ''
  child.stdout.on('data', (d) => (output += d))
  child.stderr.on('data', (d) => (output += d))
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new DemoError(`vite preview exited early:\n${output}`)
    try {
      const res = await fetch(`${BASE}/login`)
      if (res.ok) return child
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  child.kill()
  throw new DemoError(`vite preview did not answer on ${BASE} within 30 s:\n${output}`)
}

/** Waits for a locator to be visible, failing with the step name and what was expected. */
export async function expectVisible(locator, what, timeout = 10_000) {
  try {
    await locator.first().waitFor({ state: 'visible', timeout })
  } catch {
    fail(`expected to see ${what}`)
  }
}

/** `getByText`, exact for strings, regex otherwise. */
export const text = (page, value) => page.getByText(value, { exact: typeof value === 'string' })

export async function shot(page, name) {
  // Let toasts and layout settle (chart animations are off via reducedMotion).
  await page.waitForTimeout(800)
  await page.screenshot({ path: path.join(run.out, `${name}.png`) })
  log(`saved ${name}.png`)
}

export async function assertNoHorizontalOverflow(page, what) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.scrollingElement?.scrollWidth ?? 0,
    innerWidth: window.innerWidth,
  }))
  if (scrollWidth > innerWidth) {
    fail(`${what} overflows horizontally at ${innerWidth}px (scrollWidth ${scrollWidth})`)
  }
}

/** Fails when no KPI value (StatCard, `p.truncate`) is found, or when one is cut off with an ellipsis. */
export async function assertStatsNotTruncated(page, what) {
  const values = await page.evaluate(() =>
    [...document.querySelectorAll('main p.truncate')].map((p) => ({
      text: p.textContent,
      clipped: p.scrollWidth > p.clientWidth,
    })),
  )
  if (values.length === 0) fail(`${what}: no KPI values found to check`)
  const clipped = values.filter((v) => v.clipped).map((v) => v.text)
  if (clipped.length > 0) fail(`${what}: KPI values are truncated: ${clipped.join(' | ')}`)
}

export async function open(page, route) {
  await page.goto(`${BASE}${route}`)
}

/** Logs out (clears the session only, keeps the demo data) and logs in with the role's demo card. */
export async function loginAs(page, roleLabel, userName) {
  await open(page, '/login')
  await page.evaluate(() => localStorage.removeItem('smartevent.session'))
  await open(page, '/login')
  await page.getByRole('button', { name: new RegExp(`^${roleLabel}`) }).click()
  await page.waitForURL(/\/dashboard$/)
  await expectVisible(page.getByText(userName), `the logged-in user "${userName}"`)
}

/** Picks an event in the top-bar switcher. */
export async function selectEvent(page, eventName) {
  const trigger = page.getByRole('combobox', { name: 'Chọn sự kiện' })
  await trigger.click()
  await page.getByRole('option', { name: eventName }).click()
  await expectVisible(trigger.filter({ hasText: eventName }), `event "${eventName}" selected`)
  // Drop the trigger's focus ring so it does not show up in the screenshot.
  await page.evaluate(() =>
    document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined,
  )
}
