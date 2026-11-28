import { format } from 'date-fns'
import { dbSchema, type AuditLog, type Db } from '@/domain'
import { buildSeed } from '@/mocks/seed'

export const DB_KEY = 'smartevent.db'

/** What a save touched: `iot` for simulator readings only (lets the UI refresh just IoT data), else `all`. */
export interface DataChange {
  scope?: 'iot' | 'all'
}

type Listener = (change: DataChange) => void

let current: Db | null = null
const listeners = new Set<Listener>()

function persist(db: Db): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    // Storage full/blocked: keep working from memory.
  }
}

function readStored(): Db | null {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || (parsed as { schemaVersion?: unknown }).schemaVersion !== 1) return null
    const result = dbSchema.safeParse(parsed)
    // Seed dates are relative to the seeding day, so data from another day is stale: reseed.
    return result.success && result.data.seededOn === format(new Date(), 'yyyy-MM-dd') ? result.data : null
  } catch {
    return null
  }
}

/** Notifies subscribers (query invalidation, IoT ticker) after every save. */
export function subscribe(fn: Listener): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** Persists `db` as the current database and notifies subscribers with `change` (default scope `all`). */
export function saveDb(db: Db, change: DataChange = { scope: 'all' }): void {
  current = db
  persist(db)
  // A throwing listener must not reject an already committed mutation or starve later listeners.
  for (const fn of listeners) {
    try {
      fn(change)
    } catch (e) {
      console.error('Subscriber failed', e)
    }
  }
}

/** Reads the stored database; reseeds (and rewrites) when missing, corrupt, from another schema version, or seeded on another day. */
export function loadDb(): Db {
  const stored = readStored()
  if (stored) {
    current = stored
    return stored
  }
  const seed = buildSeed()
  current = seed
  persist(seed)
  return seed
}

/** Replaces everything with a fresh seed. */
export function resetDb(): Db {
  const seed = buildSeed()
  saveDb(seed)
  return seed
}

/** The in-memory single source of truth (loaded lazily). Resources must not leak it to callers. */
export function getDb(): Db {
  return current ?? loadDb()
}

export interface MutationMeta {
  actorId?: string
  action: string
  target: string
}

/**
 * Runs `fn` against the live db, then appends an audit log and persists. Validate inside `fn` before
 * changing anything: a throw skips the audit log and the save.
 */
export function mutate<T>(meta: MutationMeta, fn: (db: Db) => T): T {
  const db = getDb()
  const result = fn(db)
  const log: AuditLog = {
    id: newId('al', db.auditLogs),
    userId: meta.actorId ?? 'system',
    action: meta.action,
    target: meta.target,
    at: new Date().toISOString(),
  }
  db.auditLogs.push(log)
  saveDb(db)
  return result
}

/** Next free `${prefix}-${n}` id for a collection. */
export function newId(prefix: string, rows: readonly { id: string }[]): string {
  const taken = new Set(rows.map((r) => r.id))
  let n = rows.length + 1
  while (taken.has(`${prefix}-${n}`)) n++
  return `${prefix}-${n}`
}
