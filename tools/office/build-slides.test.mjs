import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import PizZip from 'pizzip'
import { buildSlides, EXTRA_TITLES } from './build-slides.mjs'
import { loadPptx, slideCount, getSlide, getTitle, notesText } from './lib/pptx.mjs'
import { extractText } from './lib/text.mjs'
import { FORBIDDEN, runChecks, normalize } from './check.mjs'
import { TARGETS, ORIGINALS } from './lib/paths.mjs'
import { PROJECT, MEMBERS, budgetTotal, topRisks, DEMO, evm } from './content/project.mjs'
import { formatVnd } from './lib/format.mjs'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slides-'))
const out = path.join(dir, 'deck.pptx')
const result = buildSlides(out)
const zip = loadPptx(out)
const text = await extractText(out)
const flat = normalize(text)
const slides = Array.from({ length: slideCount(zip) }, (_, i) => getSlide(zip, i + 1))
const slideText = (xml) => [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' ')

test('builds at the given path, not the target, and is idempotent', () => {
  assert.notEqual(path.resolve(out), path.resolve(TARGETS.slides))
  const again = path.join(dir, 'again.pptx')
  buildSlides(again)
  const z2 = loadPptx(again)
  for (let i = 1; i <= slideCount(zip); i++) assert.equal(getSlide(z2, i), slides[i - 1], `slide ${i}`)
})

test('12 slides: template titles kept, two extra slides inserted after slide 8', () => {
  assert.equal(result.slides, 12)
  assert.equal(slides.length, 12)
  const tpl = loadPptx(ORIGINALS.slides)
  const expected = Array.from({ length: 10 }, (_, i) => getTitle(getSlide(tpl, i + 1)))
  expected.splice(8, 0, ...EXTRA_TITLES)
  assert.deepEqual(slides.map(getTitle), expected)
  const pres = zip.file('ppt/presentation.xml').asText()
  assert.match(pres, /<p:sldSz cx="9144000" cy="5143500"/, 'slide size of the template')
  assert.equal(zip.file('ppt/theme/theme1.xml').asText(), new PizZip(fs.readFileSync(ORIGINALS.slides)).file('ppt/theme/theme1.xml').asText(), 'theme untouched')
})

test('every slide has speaker notes of 2–4 sentences', () => {
  for (let i = 1; i <= 12; i++) {
    const n = notesText(zip, i)
    const sentences = n.split('\n').filter((l) => l.trim())
    assert.ok(sentences.length >= 2 && sentences.length <= 4, `slide ${i}: ${sentences.length} câu`)
  }
})

test('passes check.mjs rules: project name, budget total, 6 members, no forbidden words', () => {
  for (const r of runChecks({ slides: text }).filter((x) => x.file === 'slides')) assert.ok(r.ok, `${r.check}: ${r.detail}`)
  assert.ok(flat.includes(PROJECT.name))
  assert.ok(flat.includes(formatVnd(budgetTotal())))
  for (const m of MEMBERS) assert.ok(slideText(slides[1]).includes(m.name), `slide 2 has ${m.name}`)
  assert.deepEqual(FORBIDDEN.filter((w) => flat.includes(w)), [])
  assert.ok(!/\[[^\]]*\]/.test(flat), 'no placeholders on slides')
})

test('no immediately repeated words', () => {
  // "PHÂN CÔNG CÔNG VIỆC" là tiêu đề gốc của template (phân công | công việc), không phải lỗi lặp từ.
  const ALLOWED = new Set(['song song', 'công công'])
  const hits = [...text.matchAll(/(?<![\p{L}\p{N}])([\p{L}\p{N}]+)[ \t]+\1(?![\p{L}\p{N}])/giu)].map((m) => m[0]).filter((h) => !ALLOWED.has(h.toLowerCase()))
  assert.deepEqual(hits, [])
})

test('every picture relationship resolves to a media file', () => {
  const parts = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
  let pics = 0
  for (const p of parts) {
    const xml = zip.file(p).asText()
    const rels = zip.file(p.replace(/slides\/(slide\d+\.xml)$/, 'slides/_rels/$1.rels'))?.asText() ?? ''
    for (const m of xml.matchAll(/r:embed="(rId\d+)"/g)) {
      const target = new RegExp(`Id="${m[1]}"[^>]*Target="([^"]+)"|Target="([^"]+)"[^>]*Id="${m[1]}"`).exec(rels)
      assert.ok(target, `${p} ${m[1]}`)
      const file = path.posix.normalize(path.posix.join('ppt/slides', target[1] ?? target[2]))
      assert.ok(zip.file(file), `${p} → ${file}`)
      pics++
    }
  }
  assert.equal(pics, 6, "bìa 1 + demo 2 + kết quả 3")
})

test('no shape extends beyond the slide; text is at least 10 pt', () => {
  const [, W, H] = zip.file('ppt/presentation.xml').asText().match(/<p:sldSz cx="(\d+)" cy="(\d+)"/).map(Number)
  slides.forEach((xml, i) => {
    for (const m of xml.matchAll(/<a:off x="(-?\d+)" y="(-?\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"\/>/g)) {
      const [x, y, cx, cy] = m.slice(1).map(Number)
      assert.ok(x >= 0 && y >= 0 && x + cx <= W && y + cy <= H, `slide ${i + 1}: ${m[0]}`)
    }
    for (const m of xml.matchAll(/ sz="(\d+)"/g)) assert.ok(Number(m[1]) >= 1000, `slide ${i + 1}: sz=${m[1]}`)
  })
})

test('slide content follows content/: demo steps, top-5 risks, EVM', () => {
  const demo = slideText(slides[8])
  for (const s of DEMO.shortSteps) assert.ok(demo.includes(s), s)
  const risk = slideText(slides[9])
  for (const r of topRisks(5)) assert.ok(risk.includes(r.id) && risk.includes(r.short), r.id)
  assert.match(slideText(slides[5]), /SPI \(tiến độ\)/)
  assert.ok(slideText(slides[5]).includes(evm().SPI.toFixed(2).replace('.', ',')))
  assert.ok((slides[8].match(/<p:pic>/g) || []).length === 2, 'demo has 2 screenshots')
})

test('architecture slide is as built and results slide carries backend stats; no stale "no backend" claims anywhere in the deck', async () => {
  const { BACKEND, PROTOTYPE } = await import('./content/project.mjs')
  const { STALE_BACKEND_CLAIMS } = await import('./check.mjs')
  const arch = slideText(slides[7])
  for (const w of ['Spring Boot', 'REST /api/v1', 'JWT', 'PostgreSQL 16', `${BACKEND.endpoints} endpoint REST`, 'ticketing', 'checkin']) assert.ok(arch.includes(w), w)
  assert.ok(!/gRPC|API Gateway|service-front/.test(arch))
  assert.match(arch, /Hướng mở rộng \(chưa làm\)/)
  const res = slideText(slides[10])
  for (const w of [String(BACKEND.endpoints), `${BACKEND.unitTestsAtLeast + BACKEND.itTestsAtLeast}+`, `${PROTOTYPE.testsAtLeast}+`]) assert.ok(res.includes(w), w)
  assert.match(slideText(slides[4]), /\d xong · \d đang làm/)
  const notes = Array.from({ length: 12 }, (_, i) => notesText(zip, i + 1)).join(' ')
  assert.deepEqual(STALE_BACKEND_CLAIMS.filter((re) => re.test(flat) || re.test(notes)).map(String), [])
})
