import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FORBIDDEN, requiredStrings, runChecks, normalize } from './check.mjs'
import { PROJECT, MEMBERS, budgetTotal } from './content/project.mjs'
import { formatVnd } from './lib/format.mjs'

const good = () => {
  const all = `${PROJECT.name} ${MEMBERS.map((m) => m.name).join(' ')}`
  const money = `${formatVnd(budgetTotal())} báo cáo tại 10/12/2026`
  return { minutes: all, xlsx: all, report: `${all} ${money}`, slides: `${all} ${money}` }
}

test('FORBIDDEN lists every global-constraint word', () => {
  for (const w of ['cảng', 'Cảng', 'container', 'Container', 'tàu', 'Tàu', 'cầu bến', 'Smart Port', 'Smart Gate', 'OCR', 'eDO',
    'Nguyễn Văn A', 'Trần Văn B', 'Lê Thị C', 'Đỗ Hải D', 'Phạm Lam E', 'Phan Ngoc F', 'Lê Văn B', 'Đỗ Văn C', 'Trần Thị D', 'Nhóm X']) {
    assert.ok(FORBIDDEN.includes(w), w)
  }
})

test('requiredStrings: name + members everywhere, money in report & slides, report date in report', () => {
  const r = requiredStrings()
  for (const k of ['minutes', 'xlsx', 'report', 'slides']) {
    assert.ok(r[k].includes(PROJECT.name), k)
    for (const m of MEMBERS) assert.ok(r[k].includes(m.name), `${k} ${m.name}`)
  }
  assert.ok(r.report.includes(formatVnd(budgetTotal())) && r.slides.includes(formatVnd(budgetTotal())))
  assert.ok(!r.xlsx.includes(formatVnd(budgetTotal())))
  assert.ok(r.report.includes('10/12/2026'))
})

test('runChecks passes on good text', () => {
  const res = runChecks(good())
  assert.ok(res.every((x) => x.ok), JSON.stringify(res.filter((x) => !x.ok)))
})

test('runChecks flags forbidden words and missing strings per file', () => {
  const t = good()
  t.report = t.report.replace(PROJECT.name, '') + ' Smart Port cảng'
  const bad = runChecks(t).filter((x) => !x.ok)
  assert.ok(bad.some((x) => x.file === 'report' && x.check === 'forbidden' && x.detail.includes('Smart Port') && x.detail.includes('cảng')))
  assert.ok(bad.some((x) => x.file === 'report' && x.check === 'required' && x.detail.includes(PROJECT.name)))
  assert.ok(bad.every((x) => x.file === 'report'))
})

test('runChecks reports a missing file', () => {
  const t = good()
  t.slides = null
  assert.ok(runChecks(t).some((x) => x.file === 'slides' && !x.ok && /không đọc được/.test(x.detail)))
})

test('normalize collapses whitespace runs (paragraph/line breaks) but keeps NBSP distinct', () => {
  assert.equal(normalize('a \n\t b'), 'a b')
  assert.equal(normalize('1 ₫'), '1 ₫')
})

test('runChecks shows the real read error message', () => {
  const t = good()
  t.xlsx = null
  const r = runChecks(t, { xlsx: 'ENOENT: no such file or directory' }).find((x) => x.file === 'xlsx')
  assert.equal(r.detail, 'không đọc được file: ENOENT: no such file or directory')
})

test('runChecks flags stale "no backend" claims in report/slides/xlsx but not in the minutes (a record of 20/11)', async () => {
  const { STALE_BACKEND_CLAIMS } = await import('./check.mjs')
  const stale = 'Tại ngày báo cáo chưa có backend thật; gateway gọi dịch vụ bằng gRPC.'
  const res = runChecks({ minutes: stale, xlsx: stale, report: stale, slides: stale }).filter((x) => x.check === 'stale')
  assert.deepEqual(res.map((x) => x.file), ['xlsx', 'report', 'slides'])
  assert.ok(res.every((x) => !x.ok))
  assert.ok(STALE_BACKEND_CLAIMS.length >= 8)
})
