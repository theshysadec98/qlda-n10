/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { dbSchema } from '@/domain'
import { buildSeedExport } from './export'

const NOW = new Date('2026-11-23T03:00:00.000Z')

describe('seed export', () => {
  it('wraps the db with its local anchor day', () => {
    const seed = buildSeedExport(NOW)
    expect(seed.anchorDate).toBe('2026-11-23')
    expect(seed.builtAt).toBe('2026-11-23T03:00:00.000Z')
    expect(seed.db.seededOn).toBe(seed.anchorDate)
  })

  it('export-seed script writes JSON that parses with dbSchema', () => {
    const dir = mkdtempSync(join(tmpdir(), 'seed-export-'))
    try {
      const out = join(dir, 'seed.json')
      const bin = join(process.cwd(), 'node_modules', 'vite-node', 'dist', 'cli.mjs')
      execFileSync(process.execPath, [bin, 'scripts/export-seed.mjs', out], { cwd: process.cwd(), stdio: 'pipe' })
      const parsed = JSON.parse(readFileSync(out, 'utf8')) as { anchorDate: string; builtAt: string; db: unknown }
      expect(parsed.anchorDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      const db = dbSchema.parse(parsed.db)
      expect(db.seededOn).toBe(parsed.anchorDate)
      expect(db.attendees.filter((a) => a.eventId === 'e1')).toHaveLength(300)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 60_000)
})
