import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import PizZip from 'pizzip'
import { buildReport, sameHeadings } from './build-report.mjs'
import { extractText } from './lib/text.mjs'
import { FORBIDDEN, STALE_BACKEND_CLAIMS, runChecks, normalize } from './check.mjs'
import { TARGETS, OFFICE_DIR } from './lib/paths.mjs'
import { PROJECT, MEMBERS, RISKS, WBS, PHASES, BACKEND, evm } from './content/project.mjs'
import { formatVnd, parseDate } from './lib/format.mjs'
import { readPermissions, constructionLog } from './content/report/data.mjs'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'report-'))
const tmp = path.join(dir, 'out.docx')
const result = buildReport(tmp, { pages: false })
const text = await extractText(tmp)
const flat = normalize(text)
const zip = new PizZip(fs.readFileSync(tmp))
const doc = zip.file('word/document.xml').asText()

test('builds at the given path, not the target, and is idempotent', () => {
  assert.notEqual(path.resolve(tmp), path.resolve(TARGETS.report))
  const again = path.join(dir, 'again.docx')
  buildReport(again, { pages: false })
  assert.equal(new PizZip(fs.readFileSync(again)).file('word/document.xml').asText(), doc)
})

test('passes check.mjs rules for the report (required strings, no forbidden words)', () => {
  const r = runChecks({ report: text }).filter((x) => x.file === 'report')
  for (const x of r) assert.ok(x.ok, `${x.check}: ${x.detail}`)
  for (const m of MEMBERS) assert.ok(flat.includes(m.name), m.name)
  assert.ok(flat.includes(PROJECT.reportDate))
  assert.deepEqual(FORBIDDEN.filter((w) => flat.includes(w)), [])
})

test('has PHẦN I…X as Heading 1, in order, each on a new page', () => {
  const parts = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
  const h1 = result.headings.filter((h) => h.level === 1).map((h) => h.text)
  assert.deepEqual(h1.map((t) => /^PHẦN ([IVX]+):/.exec(t)?.[1]), parts)
  const h1Paras = [...doc.matchAll(/<w:p><w:pPr><w:pStyle w:val="Heading1"\/>([\s\S]*?)<\/w:pPr>/g)]
  assert.equal(h1Paras.length, 10)
  for (const m of h1Paras) assert.match(m[1], /<w:pageBreakBefore\/>/)
})

test('captions: ≥ 10 figures and ≥ 8 tables, numbered 1..n in order; references point to existing numbers', () => {
  const figs = [...text.matchAll(/^Hình (\d+)\. /gm)].map((m) => Number(m[1]))
  const tabs = [...text.matchAll(/^Bảng (\d+)\. /gm)].map((m) => Number(m[1]))
  assert.ok(figs.length >= 10 && tabs.length >= 8, `${figs.length} hình, ${tabs.length} bảng`)
  assert.deepEqual(figs, figs.map((_, i) => i + 1))
  assert.deepEqual(tabs, tabs.map((_, i) => i + 1))
  assert.equal(figs.length, result.figures)
  assert.equal(tabs.length, result.tables)
  for (const m of flat.matchAll(/\((?:Hình|Bảng) (\d+)\)/g)) assert.ok(Number(m[1]) >= 1, m[0])
  for (const m of flat.matchAll(/Hình (\d+)/g)) assert.ok(Number(m[1]) <= figs.length, m[0])
  for (const m of flat.matchAll(/Bảng (\d+)/g)) assert.ok(Number(m[1]) <= tabs.length, m[0])
  // dẫn chiếu trong đoạn văn khớp với chú thích của đúng hình
  const capNo = (re) => Number(new RegExp(`Hình (\\d+)\\. ${re.source}`).exec(text)?.[1])
  assert.equal(Number(/modular monolith \(Hình (\d+)\)/.exec(flat)[1]), capNo(/Kiến trúc tổng thể/))
  assert.equal(Number(/biểu đồ tuần tự \(Hình (\d+)\)/.exec(flat)[1]), capNo(/Biểu đồ tuần tự/))
  assert.equal(Number(/Mô hình triển khai dự kiến \(Hình (\d+)\)/.exec(flat)[1]), capNo(/Mô hình triển khai/))
})

test('no immediately repeated words and PROJECT.name never prefixed by "hệ thống"', () => {
  assert.ok(!/hệ thống hệ thống/i.test(flat))
  assert.ok(!flat.toLowerCase().includes(`hệ thống ${PROJECT.name.toLowerCase()}`))
  const ALLOWED = new Set(['song song']) // từ láy hợp lệ của tiếng Việt
  const hits = [...text.matchAll(/(?<![\p{L}\p{N}])([\p{L}\p{N}]+)[ \t]+\1(?![\p{L}\p{N}])/giu)].map((m) => m[0]).filter((h) => !ALLOWED.has(h.toLowerCase()))
  assert.deepEqual(hits, [])
})

test('only the allowed placeholders remain, at the agreed places; template leftovers are gone', () => {
  for (const s of ['Ghi thông tin', 'Ghi môn học', 'Tên nhóm', 'TRANG BÌA', '….']) assert.ok(!flat.includes(s), s)
  const placeholders = [...flat.matchAll(/\[[^\]]*\]/g)].map((m) => m[0])
  assert.deepEqual(new Set(placeholders), new Set(['[cần điền]', '[chèn ảnh]']))
  assert.ok(flat.includes('Link video: [cần điền]'))
  assert.ok(flat.includes('Danh sách thành viên đề xuất cộng điểm: [cần điền]'))
})

test('docx is consistent: every image relationship exists, media files exist, content type for png', () => {
  const rels = zip.file('word/_rels/document.xml.rels').asText()
  const embeds = [...doc.matchAll(/r:embed="(rId\d+)"/g)].map((m) => m[1])
  assert.equal(embeds.length, [...doc.matchAll(/<wp:inline/g)].length)
  for (const id of embeds) {
    const rel = new RegExp(`Id="${id}"[^>]*Target="([^"]+)"`).exec(rels)
    assert.ok(rel, `rel ${id}`)
    assert.ok(zip.file(`word/${rel[1]}`), `media ${rel[1]}`)
  }
  assert.match(zip.file('[Content_Types].xml').asText(), /Extension="png"/)
  const ids = [...doc.matchAll(/<wp:docPr id="(\d+)"/g)].map((m) => m[1])
  assert.equal(new Set(ids).size, ids.length)
})

test('sections: cover section, landscape pages for wide diagrams, every section keeps the footer (page numbers)', () => {
  const sects = [...doc.matchAll(/<w:sectPr>[\s\S]*?<\/w:sectPr>/g)].map((m) => m[0])
  assert.ok(sects.length >= 5)
  for (const s of sects) assert.match(s, /<w:footerReference w:type="default" r:id="rId\d+"\/>/)
  assert.match(sects[0], /<w:titlePg\/>/)
  assert.ok(sects.filter((s) => /w:orient="landscape"/.test(s)).length >= 2)
  assert.doesNotMatch(sects.at(-1), /landscape/)
  // sơ đồ rộng nằm trong section ngang
  const landscapeBodies = doc.split(/<w:sectPr>[\s\S]*?<\/w:sectPr>/).filter((_, i) => /w:orient="landscape"/.test(sects[i] ?? ''))
  const wide = landscapeBodies.join('')
  for (const n of ['architecture.png', 'erd-operations.png', 'erd-partners-finance.png', 'checkin-sequence.png', 'deployment.png']) assert.ok(wide.includes(`name="${n}"`), n)
})

test('TOC is a real field with an entry and bookmark per heading', () => {
  assert.match(doc, /<w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u <\/w:instrText>/)
  for (const h of result.headings) {
    assert.ok(doc.includes(`w:anchor="${h.name}"`), h.text)
    assert.ok(doc.includes(`w:name="${h.name}"`), h.text)
  }
  assert.ok(flat.includes('(Nhấn F9 / Cập nhật mục lục khi mở bằng Word)'), 'pages:false → note shown')
})

test('content is derived from content/: budget, risks, WBS, meetings, permissions, construction log', () => {
  assert.ok(flat.includes('824.230.000 ₫'))
  for (const r of RISKS) assert.ok(flat.includes(r.id), r.id)
  for (const p of PHASES) assert.ok(flat.includes(p.name), p.name)
  assert.ok(flat.includes(`${WBS.length} hạng mục`))
  assert.ok(flat.includes('20/11/2026') && flat.includes('29/11/2026') && flat.includes('05/12/2026'))
  assert.ok(flat.includes('Các buổi họp tiếp theo: chưa có buổi nào thêm'))
  const perms = readPermissions()
  assert.equal(perms.vendor.budget, undefined)
  assert.equal(perms.organizer.budget, 'manage')
  assert.equal(perms.organizer.admin, undefined)
  const log = constructionLog()
  assert.equal(log[0].date, PROJECT.start)
  assert.equal(log.at(-1).date, PROJECT.reportDate)
  assert.ok((text.match(/^TC\d\d$/gm) ?? []).length >= 15)
})

test('backend is reported as built: no stale "no backend" claims; architecture says Spring Boot, PostgreSQL, REST; plans stay plans', () => {
  assert.deepEqual(STALE_BACKEND_CLAIMS.filter((re) => re.test(flat)).map(String), [])
  // tự kiểm tra bộ dò
  assert.ok(STALE_BACKEND_CLAIMS.some((re) => re.test('Tại ngày báo cáo chưa có backend thật')))
  assert.ok(STALE_BACKEND_CLAIMS.some((re) => re.test('Phần backend Spring Boot … chưa được xây dựng tại ngày báo cáo')))
  const arch = flat.slice(flat.lastIndexOf('6.3.1. Kiến trúc tổng thể'), flat.lastIndexOf('6.3.3. Thiết kế cơ sở dữ liệu')) // lastIndexOf: bỏ qua mục lục
  assert.ok(arch.length > 500)
  for (const w of ['Spring Boot', 'PostgreSQL', 'REST', 'modular monolith', 'JWT']) assert.ok(arch.includes(w), w)
  assert.ok(flat.includes('6.3.2. Hướng mở rộng kiến trúc'))
  assert.ok(flat.includes(`${BACKEND.endpoints} endpoint REST`))
  assert.ok(flat.includes(`hơn ${BACKEND.unitTestsAtLeast} unit test`) && flat.includes(`hơn ${BACKEND.itTestsAtLeast} integration test`))
  // phần chưa làm vẫn là kế hoạch, mô phỏng vẫn ghi là mô phỏng
  assert.ok(flat.includes('chưa UAT và chưa nghiệm thu'))
  assert.ok(flat.includes('chưa tích hợp thiết bị IoT/NFC thật, AI thật và cổng thanh toán'))
  assert.ok(/AI, IoT, NFC và thanh toán vẫn là mô phỏng/.test(flat))
  assert.ok(!/UAT[^.]{0,40}đã hoàn thành/.test(flat))
  for (const r of WBS.filter((x) => x.actual && x.phase >= 6)) assert.ok(flat.includes(r.actualStart) && flat.includes(r.actualEnd ?? 'đang làm từ'), r.no)
  assert.ok(flat.includes('Tiến độ thực tế ghi nhận') && flat.includes('CR-01') && flat.includes('làm thử từ 25/11/2026'))
})

test('report modules stay small (≤ 250 lines each)', () => {
  const d = path.join(OFFICE_DIR, 'content', 'report')
  for (const f of fs.readdirSync(d)) {
    const n = fs.readFileSync(path.join(d, f), 'utf8').split('\n').length
    assert.ok(n <= 250, `${f}: ${n} dòng`)
  }
})

test('nothing before the report date is called "dự kiến" (planned): meetings 2 and 3 and earlier work are reported as held/done', () => {
  const late = []
  for (const m of flat.matchAll(/dự kiến[^.;:()]{0,80}/gi)) {
    for (const d of m[0].matchAll(/(\d{2})(?:–\d{2})?\/(\d{2})\/(\d{4})/g)) {
      if (parseDate(`${d[1]}/${d[2]}/${d[3]}`) < parseDate(PROJECT.reportDate)) late.push(m[0])
    }
  }
  assert.deepEqual(late, [])
  assert.ok(flat.includes('đã tổ chức 3 buổi họp'))
  // tự kiểm tra bộ dò: một câu "dự kiến" với ngày đã qua phải bị bắt
  assert.equal([...'họp dự kiến cuối tuần 28–29/11/2026'.matchAll(/(\d{2})(?:–\d{2})?\/(\d{2})\/(\d{4})/g)].length, 1)
})

test('EVM table matches content/evm.mjs; quality plan and change-request form are present', () => {
  const e = evm()
  for (const v of [e.BAC, e.PV, e.EV, e.AC, e.EAC]) assert.ok(flat.includes(formatVnd(v)), formatVnd(v))
  assert.ok(flat.includes(`SPI = ${e.SPI.toFixed(2).replace('.', ',')}`))
  assert.ok(flat.includes('7.4. Kế hoạch quản lý chất lượng'))
  assert.ok(flat.includes('Definition of Done'))
  assert.ok(flat.includes('Mẫu phiếu yêu cầu thay đổi'))
})

test('sameHeadings accepts identical level/text lists and rejects a different one', () => {
  const ours = [{ level: 1, text: 'PHẦN I: A' }, { level: 2, text: '1.1. **B**' }]
  assert.ok(sameHeadings([{ level: 1, text: 'PHẦN I: A' }, { level: 2, text: '1.1. B' }], ours))
  assert.ok(!sameHeadings([{ level: 1, text: 'PHẦN I: A' }, { level: 2, text: '1.2. B' }], ours))
  assert.ok(!sameHeadings([{ level: 1, text: 'PHẦN I: A' }], ours))
})
