import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import PizZip from 'pizzip'
import { buildMinutes } from './build-minutes.mjs'
import { extractText } from './lib/text.mjs'
import { FORBIDDEN } from './check.mjs'
import { TARGETS } from './lib/paths.mjs'
import { MEMBERS, MODULES, MODULE_CLUSTERS, KICKOFF_TECH_STACK, MEETINGS } from './content/project.mjs'

const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'minutes-')), 'out.docx')
buildMinutes(tmp)
const text = await extractText(tmp)

test('builds a readable docx at the given path, not the target', () => {
  assert.notEqual(path.resolve(tmp), path.resolve(TARGETS.minutes))
  assert.ok(fs.statSync(tmp).size > 5000)
  const zip = new PizZip(fs.readFileSync(tmp))
  assert.ok(zip.file('word/document.xml'))
  assert.ok(zip.file('word/numbering.xml'))
})

test('is idempotent', () => {
  const again = path.join(path.dirname(tmp), 'again.docx')
  buildMinutes(again)
  const a = new PizZip(fs.readFileSync(tmp)).file('word/document.xml').asText()
  const b = new PizZip(fs.readFileSync(again)).file('word/document.xml').asText()
  assert.equal(a, b)
})

test('lists every member with role and duties; role keeps a single "&"', () => {
  for (const m of MEMBERS) {
    assert.ok(text.includes(m.name), m.name)
    assert.ok(text.includes(m.role), m.role)
    assert.ok(text.includes(m.kickoffDuties ?? m.duties), `duties of ${m.name}`)
  }
  assert.ok(text.includes('BA & UI/UX Designer'))
  assert.ok(!text.includes('&amp;'))
})

test('13 modules in 5 clusters', () => {
  assert.equal(MODULES.length, 13)
  assert.equal(MODULE_CLUSTERS.length, 5)
  assert.deepEqual(MODULE_CLUSTERS.flatMap((c) => c.modules).sort(), MODULES.map((m) => m.key).sort())
  for (const c of MODULE_CLUSTERS) assert.ok(text.includes(c.label), c.label)
  for (const m of MODULES) assert.ok(text.includes(m.label), m.label)
})

test('tech stack, schedule, attendance, placeholders, deadline', () => {
  for (const t of KICKOFF_TECH_STACK) assert.ok(text.includes(`${t.layer}:`) && text.includes(t.tech), t.layer)
  assert.ok(text.includes('22h00 – 23h30, Thứ Sáu, ngày 20/11/2026'))
  assert.ok(text.includes('Họp trực tuyến qua Google Meet'))
  assert.ok(text.includes('4/6'))
  assert.ok(text.includes('Thành viên tham dự: [cần điền]'))
  assert.ok(text.includes('[chèn ảnh]'))
  assert.ok(text.includes('xác nhận [cần điền]'))
  assert.ok(text.includes('Trước 18h00 ngày 27/11/2026'))
  assert.ok(text.includes('SmartEvent'))
  for (const a of MEETINGS[0].assignments) assert.ok(text.includes(a.task), a.member)
  assert.ok(!text.includes('Toàn bộ 6 thành viên'))
})

test('keeps the 5 numbered sections and has no forbidden words', () => {
  for (const h of ['1. THÀNH PHẦN', '2. NGÀY HỌP', '3. NỘI DUNG', '4. HÌNH ẢNH / VIDEOS', '5. KẾT LUẬN']) assert.ok(text.includes(h), h)
  const hits = FORBIDDEN.filter((w) => text.includes(w))
  assert.deepEqual(hits, [])
})

test('cloned paragraphs have unique paraIds and the old image is gone', () => {
  const zip = new PizZip(fs.readFileSync(tmp))
  const ids = [...zip.file('word/document.xml').asText().matchAll(/w14:paraId="([0-9A-F]+)"/g)].map((m) => m[1])
  assert.equal(new Set(ids).size, ids.length)
  assert.ok(!zip.file('word/media/image1.png'))
})

test('no repeated words ("hệ thống hệ thống", or any immediate word repeat)', () => {
  assert.ok(!/hệ thống hệ thống/i.test(text))
  const hits = [...text.matchAll(/(?<![\p{L}\p{N}])([\p{L}\p{N}]+)[ \t]+\1(?![\p{L}\p{N}])/giu)].map((m) => m[0])
  assert.deepEqual(hits, [])
})
