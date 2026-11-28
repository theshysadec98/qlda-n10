import { withLatency } from './delay'
import { getDb } from './store'
import type { Db } from '@/domain'

/** Deep copy so callers (React Query cache) never share references with the in-memory db. */
export function copy<T>(value: T): T {
  return structuredClone(value)
}

/** Resolves `select(db)` as a copy after simulated latency. */
export function read<T>(select: (db: Db) => T): Promise<T> {
  return withLatency(() => copy(select(getDb())))
}

/** Resolves the row with `id`, or rejects with `Không tìm thấy <what>`. */
export function readById<T extends { id: string }>(select: (db: Db) => T[], what: string, id: string): Promise<T> {
  return withLatency(() => copy(findById(select(getDb()), what, id)))
}

export function findById<T extends { id: string }>(rows: T[], what: string, id: string): T {
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error(`Không tìm thấy ${what}`)
  return row
}

/** Keeps rows whose field equals the (defined) filter value. */
export function matches<T>(row: T, filter: Partial<Record<keyof T, unknown>>): boolean {
  return (Object.keys(filter) as (keyof T)[]).every((k) => filter[k] === undefined || row[k] === filter[k])
}
