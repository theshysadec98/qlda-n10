// Exports the outputs of the rule-based AI simulators for the shared seed: `npm run export-ai-golden [seedPath] [outPath]`.
// The backend golden test (AiGoldenIT) loads the same seed with its clock fixed at `builtAt` and must return the same values.
// The seed is rebuilt from seed.json's own `builtAt`, and the script fails if that rebuild differs from seed.json
// (then re-run `npm run export-seed` followed by this script, so both files come from one `now`).
// Runs through vite-node so the `@/` alias and TS sources resolve. Wall-clock must be Vietnam time, as for export-seed.
process.env.TZ = 'Asia/Ho_Chi_Minh'

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { buildSeedExport } from '../src/mocks/seed/export.ts'
import {
  chat,
  forecastAttendance,
  recommendSessions,
  suggestStaffing,
  summarizeFeedback,
} from '../src/simulators/ai.ts'
import { SAMPLE_QUESTIONS as CHAT_CHIPS } from '../src/features/analytics/components/ChatAssistant.tsx'

// npm runs scripts from the package root, so the defaults are relative to smart-event-web.
const DEFAULT_SEED = '../smart-event-api/src/main/resources/seed/seed.json'
const DEFAULT_OUT = '../smart-event-api/src/test/resources/ai-golden.json'
const seedPath = resolve(process.argv[2] ?? DEFAULT_SEED)
const outPath = resolve(process.argv[3] ?? DEFAULT_OUT)

const shared = JSON.parse(readFileSync(seedPath, 'utf8'))
const now = new Date(shared.builtAt)
const rebuilt = buildSeedExport(now)
if (JSON.stringify(rebuilt) !== JSON.stringify(shared)) {
  throw new Error(
    `${seedPath} does not match the seed builder at ${shared.builtAt}: run export-seed, then export-ai-golden`,
  )
}
const { db } = rebuilt

/** Simulator sample questions (fallback answer) + the chat chips of the analytics page + revenue shorthand + unknown. */
const SIMULATOR_SAMPLES = [
  'Có bao nhiêu người tham dự?',
  'Doanh thu hiện tại là bao nhiêu?',
  'Ngân sách đã dùng bao nhiêu?',
  'Phiên tiếp theo là gì?',
  'Tình hình check-in thế nào?',
]
const questions = [
  ...new Set([...SIMULATOR_SAMPLES, ...CHAT_CHIPS, 'doanh thu', 'Thời tiết hôm nay thế nào?']),
]

const golden = {
  builtAt: shared.builtAt,
  forecast: { e1: forecastAttendance(db, 'e1'), e3: forecastAttendance(db, 'e3') },
  recommendations: [
    ['att-demo', 3],
    ['att-e1-002', 5],
    ['att-e2-001', 5],
  ].map(([attendeeId, limit]) => ({
    attendeeId,
    limit,
    result: recommendSessions(db, attendeeId, limit),
  })),
  staffing: { e1: suggestStaffing(db, 'e1', db.readings) },
  feedbackSummary: { e3: summarizeFeedback(db, 'e3'), e1: summarizeFeedback(db, 'e1') },
  chat: {
    eventId: 'e1',
    cases: questions.map((question) => ({ question, answer: chat(db, 'e1', question, now) })),
  },
}

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, `${JSON.stringify(golden, null, 2)}\n`)
console.log(`ai golden exported for seed ${shared.builtAt} -> ${outPath}`)
