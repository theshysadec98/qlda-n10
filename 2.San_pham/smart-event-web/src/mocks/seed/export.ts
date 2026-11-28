import type { Db } from '@/domain'
import { buildSeed } from './index'

/** Shape of the shared seed file consumed by the backend (`seed/seed.json`). */
export interface SeedExport {
  /** Local day (Asia/Ho_Chi_Minh, yyyy-MM-dd) all dates in `db` are relative to. */
  anchorDate: string
  /** Exact instant (ISO-8601 UTC) the seed was built at; now-relative timestamps are shifted by loadInstant - builtAt. */
  builtAt: string
  db: Db
}

/** Builds the deterministic seed for `now` and wraps it with its anchor day. */
export function buildSeedExport(now: Date = new Date()): SeedExport {
  const db = buildSeed(now)
  return { anchorDate: db.seededOn, builtAt: now.toISOString(), db }
}
