import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildDiagrams, withMermaidPage, parseInBrowser, DIAGRAMS, DIAGRAMS_DIR, TARGET_WIDTH } from './build-diagrams.mjs'
import { FORBIDDEN } from './check.mjs'
import { ROLES, BACKEND } from './content/project.mjs'
import { ROOT } from './lib/paths.mjs'
import * as REPORT_KIT from './content/report/kit.mjs'

const NAMES = DIAGRAMS.map((d) => d.name)
const EXT = Object.fromEntries(DIAGRAMS.map((d) => [d.name, d.ext || 'mmd']))
const src = (n) => fs.readFileSync(path.join(DIAGRAMS_DIR, `${n}.${EXT[n]}`), 'utf8')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'diag-'))
after(() => fs.rmSync(dir, { recursive: true, force: true }))

const ENTITIES = [
  'Event', 'Session', 'Room', 'Speaker', 'Attendee', 'TicketType', 'Order', 'Ticket', 'CheckIn', 'DiscountCode',
  'Staff', 'Shift', 'Zone', 'Device', 'Reading', 'Vendor', 'VendorContract', 'VendorDelivery', 'Sponsor',
  'Sponsorship', 'SponsorBenefit', 'BoothVisit', 'BudgetItem', 'Income', 'Feedback', 'User', 'AuditLog',
]

function pngSize(file) {
  const b = fs.readFileSync(file)
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), bytes: b.length }
}

const built = await buildDiagrams(dir)

test('builds one PNG per diagram with sane dimensions', () => {
  assert.deepEqual(built.map((b) => b.name), NAMES)
  for (const b of built) {
    const { w, h, bytes } = pngSize(b.file)
    assert.ok(w >= 1000 && h >= 300, `${b.name}: ${w}x${h}`)
    assert.ok(bytes > 20000, `${b.name}: ${bytes} bytes`)
  }
})

test('legibility: natural SVG width is at most 1.3 x target width', () => {
  for (const b of built) assert.ok(b.naturalWidth <= TARGET_WIDTH * 1.3, `${b.name}: ${b.naturalWidth}px`)
})

test('every .mmd parses in mermaid', async () => {
  await withMermaidPage(async (page) => {
    for (const name of NAMES.filter((n) => EXT[n] === 'mmd')) assert.equal(await parseInBrowser(page, src(name)), true, name)
  })
})

test('hand-authored SVGs are well-formed and no label/title text overlaps a node, title or label', async () => {
  await withMermaidPage(async (page) => {
    for (const name of NAMES.filter((n) => EXT[n] === 'svg')) {
      const res = await page.evaluate((text) => {
        const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
        if (doc.querySelector('parsererror')) return { error: 'parsererror' }
        const box = document.getElementById('box')
        box.innerHTML = text
        const svg = box.querySelector('svg')
        const bb = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }
        const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
        const texts = [...svg.querySelectorAll('text.lbl, g.group > text')].map((el) => ({ t: el.textContent, b: bb(el) }))
        const shapes = [...svg.querySelectorAll('g.node > rect, g.usecase > ellipse, g.actor > rect')].map((el) => bb(el))
        const bad = []
        texts.forEach((a, i) => {
          shapes.forEach((s) => hit(a.b, s) && bad.push(a.t + ' x shape'))
          texts.forEach((b, j) => j > i && hit(a.b, b.b) && bad.push(a.t + ' x ' + b.t))
        })
        return { bad }
      }, src(name))
      assert.equal(res.error, undefined, name)
      assert.deepEqual(res.bad, [], name)
    }
  })
})

test('use case set mentions all 6 role labels and has a system boundary', () => {
  const t = NAMES.filter((n) => n.startsWith('usecase')).map(src).join('\n')
  for (const r of ROLES) assert.ok(t.includes(r.label), r.label)
  assert.ok(t.includes('Hệ thống SmartEvent'))
})

test('ERD set mentions every entity', () => {
  const t = NAMES.filter((n) => n.startsWith('erd')).map(src).join('\n')
  for (const e of ENTITIES) assert.match(t, new RegExp(String.raw`\b${e}\b`), e)
  assert.match(src('erd-operations'), /deviceId PK, FK[\s\S]*datetime at PK/, 'Reading composite key')
})

test('sequence has an alt with at least 2 else branches', () => {
  const t = src('checkin-sequence')
  assert.match(t, /^\s*alt /m)
  assert.ok((t.match(/^\s*else /gm) || []).length >= 2)
})

test('architecture is as built: Spring Boot modular monolith with every backend package, REST + JWT, PostgreSQL; no gRPC/Redis/MQTT/WebSocket', () => {
  const t = src('architecture')
  const main = path.join(ROOT, BACKEND.path, 'src', 'main', 'java', 'vn', 'nhom10', 'smartevent')
  const pkgs = fs.readdirSync(main, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'common').map((d) => d.name)
  assert.equal(pkgs.length, BACKEND.modules)
  for (const p of [...pkgs, 'common']) assert.match(t, new RegExp(`>${p}<`), p)
  for (const w of ['Spring Boot', 'modular monolith', 'REST', 'JWT', 'PostgreSQL', 'Flyway', 'polling']) assert.ok(t.includes(w), w)
  for (const re of [/gRPC/, /Redis/, /MQTT/, /WebSocket/]) assert.doesNotMatch(t, re)
})

test('deployment: Docker Compose (nginx + smart-event-api), managed PostgreSQL, venue devices over HTTPS; no gRPC/Redis/MQTT', () => {
  const t = src('deployment')
  for (const w of ['Docker Compose', 'nginx', 'smart-event-api', 'PostgreSQL', 'HTTPS', '/readings']) assert.ok(t.includes(w), w)
  for (const re of [/gRPC/, /Redis/, /MQTT/, /mosquitto/i, /WebSocket/]) assert.doesNotMatch(t, re)
})

test('check-in sequence is the real flow: REST /checkins, row lock in PostgreSQL, 200 with ok/reason, polling', () => {
  const t = src('checkin-sequence')
  for (const w of ['POST /api/v1/checkins', 'CheckInService', 'PESSIMISTIC_WRITE', 'PostgreSQL', 'already_used', 'polling']) assert.ok(t.includes(w), w)
  for (const re of [/gRPC/, /Redis/, /MQTT/, /WebSocket/, /409/, /422/]) assert.doesNotMatch(t, re)
})

test('no forbidden words in sources', () => {
  for (const name of NAMES) for (const w of FORBIDDEN) assert.ok(!src(name).includes(w), `${name}: ${w}`)
})

test('check-in sequence text is at least 7 pt on its landscape report page', () => {
  // Báo cáo đặt sơ đồ này trên trang ngang: rộng tối đa = vùng chữ trang ngang − 1 cm, cao tối đa 14,5 cm (content/report/p06-design.mjs).
  const { LANDSCAPE, textWidthCm } = REPORT_KIT
  const maxW = textWidthCm(LANDSCAPE) - 1
  const maxH = 14.5
  const b = built.find((x) => x.name === 'checkin-sequence')
  const shrink = Math.min(1, (TARGET_WIDTH - 48) / b.naturalWidth) // renderOne co SVG về TARGET_WIDTH − 48
  const css = { w: b.naturalWidth * shrink + 48, h: b.naturalHeight * shrink + 48 } // ảnh có lề 24 px mỗi bên
  const cmPerPx = Math.min(maxW / css.w, maxH / css.h)
  const pt = 20 * shrink * cmPerPx * 28.3465 // messageFontSize = 20
  assert.ok(pt >= 7, `${pt.toFixed(2)} pt (${b.naturalWidth}x${b.naturalHeight})`)
})
