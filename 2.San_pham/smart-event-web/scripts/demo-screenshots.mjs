/**
 * Dev-only: walks the 6-step demo flow (spec §5.3) in headless Chromium against the production build and saves
 * the screenshots used by the report and slides.
 *
 *   npm run screenshots                      # build, preview on port 4317, run the flow, stop the preview
 *   npm run screenshots -- --no-build        # reuse the existing dist/
 *   npm run screenshots -- --out <dir>       # write PNGs to <dir> (default ROOT/tools/screenshots)
 *   npm run screenshots -- --api http        # same flow on the real backend (see below)
 *
 * `--api http`: starts PostgreSQL (docker compose) and the Spring Boot API (profile dev) unless /actuator/health
 * is already UP, builds the web app with VITE_API_MODE=http, resets the backend demo data, runs the flow, and
 * stops the backend only if this script started it. Screenshots default to a new temp directory so the committed
 * mock-mode set in ROOT/tools/screenshots is not overwritten (pass --out to choose).
 *
 * Every step asserts the texts the demo relies on and exits non-zero with a clear message when one is missing;
 * uncaught page errors and console errors fail the run too.
 * Plumbing lives in scripts/demo/harness.mjs + backend.mjs, the steps in scripts/demo/steps-*.mjs.
 */
import { mkdirSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'
import { API_BASE_URL, ensureBackend, ensureDatabase, resetBackendData } from './demo/backend.mjs'
import {
  DESKTOP,
  DemoError,
  assertBuiltMode,
  build,
  log,
  run,
  startPreview,
} from './demo/harness.mjs'
import {
  feedbackAndWrapUp,
  organizerMonitors,
  partnersUpdate,
  staffChecksIn,
} from './demo/steps-event.mjs'
import { attendeeBuysTicket, loginScreen, organizerPlans } from './demo/steps-setup.mjs'

function parseArgs(argv) {
  const valueOf = (flag) => {
    const index = argv.indexOf(flag)
    if (index === -1) return undefined
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) throw new DemoError(`${flag} needs a value`)
    return value
  }
  const out = valueOf('--out')
  const api = valueOf('--api') ?? 'mock'
  if (api !== 'mock' && api !== 'http')
    throw new DemoError(`--api must be mock or http, got "${api}"`)
  return { build: !argv.includes('--no-build'), out: out ? path.resolve(out) : undefined, api }
}

async function runFlow(page) {
  await loginScreen(page)
  await organizerPlans(page)
  await attendeeBuysTicket(page)
  const checkInCount = await staffChecksIn(page)
  await organizerMonitors(page, checkInCount)
  await partnersUpdate(page)
  await feedbackAndWrapUp(page)
}

/** Prepares the backend in http mode; resolves to the cleanup that stops what this run started. */
async function prepareApi(args) {
  if (!args.build) assertBuiltMode(args.api)
  if (args.api === 'mock') {
    if (args.build) build('mock')
    return () => {}
  }
  ensureDatabase()
  const stopBackend = await ensureBackend()
  try {
    if (args.build) build('http', { VITE_API_BASE_URL: API_BASE_URL })
    await resetBackendData()
  } catch (e) {
    stopBackend()
    throw e
  }
  return stopBackend
}

async function main() {
  const startedAt = Date.now()
  const args = parseArgs(process.argv.slice(2))
  if (args.out) run.out = args.out
  else if (args.api === 'http')
    run.out = path.join(os.tmpdir(), `smartevent-demo-http-${Date.now()}`)
  log(`api mode: ${args.api}`)
  const stopBackend = await prepareApi(args)
  let preview
  let browser
  const errors = []
  try {
    mkdirSync(run.out, { recursive: true })
    preview = await startPreview()
    browser = await chromium.launch()
    const page = await browser.newPage({
      viewport: DESKTOP,
      locale: 'vi-VN',
      timezoneId: 'Asia/Ho_Chi_Minh',
      reducedMotion: 'reduce',
    })
    page.on('pageerror', (e) => errors.push(`[${run.step}] page error: ${e.message}`))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`[${run.step}] console error: ${m.text()}`)
    })
    await runFlow(page)
    if (errors.length) throw new DemoError(`page/console errors:\n${errors.join('\n')}`)
    for (const { name, seconds } of run.timings) log(`${seconds.toFixed(1).padStart(6)} s  ${name}`)
    log(`done in ${Math.round((Date.now() - startedAt) / 1000)} s — screenshots in ${run.out}`)
  } finally {
    await browser?.close()
    preview?.kill()
    stopBackend()
  }
}

main().catch((e) => {
  console.error(`\n[demo] FAILED: ${e instanceof DemoError ? e.message : (e?.stack ?? e)}`)
  process.exit(1)
})
