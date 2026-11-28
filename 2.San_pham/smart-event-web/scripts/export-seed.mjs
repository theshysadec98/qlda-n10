// Exports the deterministic demo seed shared with the backend: `npm run export-seed [outPath]`.
// Runs through vite-node so the `@/` alias and TS sources resolve. Writes { anchorDate, builtAt, db } (2-space JSON).
// Wall-clock must be Vietnam time (the seed builder formats the anchor day in the process time zone).
process.env.TZ = 'Asia/Ho_Chi_Minh'

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { buildSeedExport } from '../src/mocks/seed/export.ts'

// npm runs scripts from the package root, so the default is relative to smart-event-web.
const DEFAULT_OUT = '../smart-event-api/src/main/resources/seed/seed.json'
const outPath = resolve(process.argv[2] ?? DEFAULT_OUT)

const seed = buildSeedExport(new Date())
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, `${JSON.stringify(seed, null, 2)}\n`)
console.log(`seed exported: anchor ${seed.anchorDate} -> ${outPath}`)
