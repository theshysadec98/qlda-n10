/**
 * Backend lifecycle for `--api http`: PostgreSQL via docker compose, the Spring Boot API (profile `dev`) started
 * only when /actuator/health is not UP, and a demo-data reset before the flow.
 */
import { spawn, spawnSync } from 'node:child_process'
import { createWriteStream, existsSync, readdirSync, readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DemoError, WEB, log } from './harness.mjs'

export const API_DIR = path.resolve(WEB, '../smart-event-api')
export const API_ORIGIN = 'http://localhost:8080'
export const API_BASE_URL = `${API_ORIGIN}/api/v1`
const HEALTH_TIMEOUT_MS = 120_000
const IS_WINDOWS = process.platform === 'win32'
const MIN_JAVA = 21

/** Major Java version of a JDK home (from its `release` file), or 0 when unknown. */
function javaMajor(home) {
  const release = path.join(home, 'release')
  if (!existsSync(release)) return 0
  const match = /JAVA_VERSION="(\d+)/.exec(readFileSync(release, 'utf8'))
  return match ? Number(match[1]) : 0
}

/** Usual Windows install roots scanned for a JDK (newest folder name first). */
const WINDOWS_JDK_ROOTS = ['C:\\Program Files\\Java', 'C:\\Program Files\\Eclipse Adoptium']

/** Major version of the `java` on PATH (`java -version` prints to stderr), or 0 when missing/unparsable. */
function pathJavaMajor() {
  const result = spawnSync('java', ['-version'], { encoding: 'utf8' })
  const match = /version "(\d+)(?:\.(\d+))?/.exec(`${result.stderr ?? ''}${result.stdout ?? ''}`)
  if (!match) return 0
  // Legacy scheme "1.8.0" → 8.
  return match[1] === '1' ? Number(match[2] ?? 0) : Number(match[1])
}

/**
 * Environment for mvnw: JAVA_HOME = `SMARTEVENT_JAVA_HOME`, else `JAVA_HOME` if it is JDK 21+, else a JDK 21+
 * under the usual Windows folders; otherwise, if the `java` on PATH is 21+, JAVA_HOME is removed so mvnw uses it
 * (a stale JAVA_HOME pointing at an old JDK would win over PATH). Throws when none qualifies.
 */
export function resolveJavaEnv() {
  const candidates = [process.env.SMARTEVENT_JAVA_HOME, process.env.JAVA_HOME].filter(Boolean)
  if (IS_WINDOWS) {
    for (const root of WINDOWS_JDK_ROOTS.filter((r) => existsSync(r))) {
      for (const dir of readdirSync(root).sort().reverse()) candidates.push(path.join(root, dir))
    }
  }
  const home = candidates.find((c) => javaMajor(c) >= MIN_JAVA)
  if (home) return { label: `JAVA_HOME=${home}`, env: { ...process.env, JAVA_HOME: home } }
  if (pathJavaMajor() >= MIN_JAVA) {
    const env = { ...process.env }
    delete env.JAVA_HOME
    return { label: 'java on PATH', env }
  }
  throw new DemoError(
    `không tìm thấy JDK ${MIN_JAVA}+: đặt SMARTEVENT_JAVA_HOME (hoặc JAVA_HOME) trỏ tới thư mục JDK ${MIN_JAVA}, ` +
      `hoặc đưa java ${MIN_JAVA} lên PATH`,
  )
}

/** `docker compose up -d --wait` in smart-event-api (PostgreSQL on localhost:5433). */
export function ensureDatabase() {
  log('docker compose up -d --wait (PostgreSQL) …')
  const result = spawnSync('docker compose up -d --wait', {
    cwd: API_DIR,
    stdio: 'inherit',
    shell: true,
  })
  if (result.status !== 0)
    throw new DemoError('docker compose up failed — is Docker Desktop running?')
}

async function isHealthy() {
  try {
    const res = await fetch(`${API_ORIGIN}/actuator/health`, {
      signal: AbortSignal.timeout(2000),
    })
    return res.ok && (await res.json()).status === 'UP'
  } catch {
    return false
  }
}

/** Kills the backend and its child JVM (mvnw forks the application). */
function killTree(child) {
  if (child.exitCode !== null) return
  if (IS_WINDOWS)
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  else process.kill(-child.pid, 'SIGTERM')
}

/**
 * Reuses a backend that is already UP; otherwise starts `mvnw spring-boot:run` (profile dev) and waits for
 * /actuator/health ≤ 120 s. Resolves to `stop()`, which only stops a backend this script started.
 */
export async function ensureBackend() {
  if (await isHealthy()) {
    log(`backend already UP at ${API_ORIGIN} — reusing it`)
    return () => {}
  }
  const java = resolveJavaEnv()
  const logFile = path.join(os.tmpdir(), 'smartevent-demo-backend.log')
  // Windows: the NIO selector's loopback pipe needs a writable unix-domain tmpdir (see 2.San_pham/README.md).
  const jvmArgs = IS_WINDOWS
    ? ['"-Dspring-boot.run.jvmArguments=-Djdk.net.unixdomain.tmpdir=C:\\Windows\\Temp"']
    : []
  const mvnw = IS_WINDOWS ? '.\\mvnw.cmd' : './mvnw'
  const command = [
    mvnw,
    '-B',
    'spring-boot:run',
    '-Dspring-boot.run.profiles=dev',
    ...jvmArgs,
  ].join(' ')
  log(`starting backend: ${command} (${java.label}, log ${logFile}) …`)
  const child = spawn(command, {
    cwd: API_DIR,
    env: java.env,
    shell: true,
    detached: !IS_WINDOWS,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  // Ctrl+C / kill while waiting or during the flow: stop the backend this script started, then exit.
  const onSignal = (signal) => {
    log(`${signal}: stopping the backend started by this script`)
    killTree(child)
    process.exit(130)
  }
  process.once('SIGINT', onSignal)
  process.once('SIGTERM', onSignal)
  const stop = () => {
    process.off('SIGINT', onSignal)
    process.off('SIGTERM', onSignal)
    killTree(child)
  }
  const out = createWriteStream(logFile)
  child.stdout.pipe(out)
  child.stderr.pipe(out)
  const started = Date.now()
  while (Date.now() - started < HEALTH_TIMEOUT_MS) {
    if (child.exitCode !== null) {
      stop()
      throw new DemoError(`backend exited early (code ${child.exitCode}) — see ${logFile}`)
    }
    if (await isHealthy()) {
      log(`backend UP after ${Math.round((Date.now() - started) / 1000)} s`)
      return () => {
        log('stopping the backend started by this script')
        stop()
      }
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
  stop()
  throw new DemoError(`backend not UP within ${HEALTH_TIMEOUT_MS / 1000} s — see ${logFile}`)
}

async function postJson(url, body, token) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) throw new DemoError(`POST ${url} → ${res.status} ${await res.text()}`)
  return res.status === 204 ? undefined : res.json()
}

/** Restores the demo seed: demo-login as the organizer, then `POST /system/reset`. */
export async function resetBackendData() {
  const { token } = await postJson(`${API_BASE_URL}/auth/demo-login`, { userId: 'u-organizer' })
  await postJson(`${API_BASE_URL}/system/reset`, undefined, token)
  log('backend demo data reset')
}
