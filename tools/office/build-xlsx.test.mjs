import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import ExcelJS from 'exceljs'
import { buildXlsx, ganttWeeks, STATUS_FILL, TET_FILL } from './build-xlsx.mjs'
import { extractText } from './lib/text.mjs'
import { FORBIDDEN } from './check.mjs'
import { TARGETS } from './lib/paths.mjs'
import { parseDate } from './lib/format.mjs'
import { PROJECT, MEMBERS, PHASES, WBS } from './content/project.mjs'

const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'xlsx-')), 'out.xlsx')
await buildXlsx(tmp)
const wb = new ExcelJS.Workbook()
await wb.xlsx.readFile(tmp)
const main = wb.worksheets[0]
const sum = wb.getWorksheet('Tổng hợp')
const gantt = wb.getWorksheet('Gantt')
const phaseCount = PHASES.filter((p) => p.no != null).length

const rowByNo = (ws, no) => {
  let found
  ws.eachRow((r) => {
    if (String(r.getCell(1).value) === no) found = r
  })
  return found
}

test('builds to the given path, not the target', () => {
  assert.notEqual(path.resolve(tmp), path.resolve(TARGETS.xlsx))
  assert.deepEqual(wb.worksheets.map((w) => w.name).slice(1), ['Tổng hợp', 'Gantt', 'Biên bản họp'])
})

test('title row, header kept, WBS + phase rows', () => {
  assert.ok(String(main.getCell('A1').value).includes(PROJECT.name))
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((c) => main.getRow(2).getCell(c).value?.toString().trim()),
    ['STT', 'Tên công việc', 'Chi tiết công việc', 'Người thực hiện', 'Người Review', 'Ngày bắt đầu', 'Thời gian Review', 'Ngày kết thúc', 'Trạng thái', 'Ghi chú'],
  )
  assert.equal(main.rowCount - 2, WBS.length + phaseCount)
  assert.equal(rowByNo(main, 'I').getCell(2).font.bold, true)
  assert.equal(rowByNo(main, 'X').getCell(2).value, PHASES.at(-1).name)
})

test('sample task matches WBS with real dates', () => {
  const t = WBS.find((x) => x.no === '6.1') ?? WBS.find((x) => x.phase === 6)
  const r = rowByNo(main, t.no)
  assert.equal(r.getCell(4).value, t.owner)
  assert.equal(r.getCell(5).value, t.reviewer)
  assert.equal(r.getCell(9).value, t.status)
  for (const [col, s] of [[6, t.start], [7, t.reviewAt], [8, t.end]]) {
    const v = r.getCell(col).value
    assert.ok(v instanceof Date)
    assert.equal(v.getTime(), parseDate(s).getTime())
    assert.equal(r.getCell(col).numFmt, 'dd/mm/yyyy')
  }
})

test('status validation, conditional fill, freeze, filter, print setup', () => {
  const dv = main.getCell('I5').dataValidation
  assert.equal(dv.type, 'list')
  assert.equal(dv.formulae[0], '"Hoàn thành,Đang làm,Kế hoạch"')
  assert.equal(main.conditionalFormattings.length, 1)
  assert.equal(main.views[0].state, 'frozen')
  assert.ok(main.autoFilter)
  assert.equal(main.pageSetup.orientation, 'landscape')
  assert.equal(main.pageSetup.fitToWidth, 1)
})

test('Tổng hợp: COUNTIFS over sheet 1, one row per member with role, total row', () => {
  MEMBERS.forEach((m, i) => {
    const r = sum.getRow(3 + i)
    assert.equal(r.getCell(2).value, m.name)
    assert.equal(r.getCell(3).value, m.role)
    for (const c of [4, 5, 6]) {
      const f = r.getCell(c).value.formula
      assert.match(f, new RegExp(`^COUNTIFS\\('${main.name}'!`))
    }
    assert.equal(r.getCell(7).value.result, WBS.filter((t) => t.owner === m.name).length)
  })
  const tot = sum.getRow(3 + MEMBERS.length)
  assert.equal(tot.getCell(1).value, 'Tổng cộng')
  assert.equal(tot.getCell(7).value.result, WBS.length)
  assert.match(tot.getCell(4).value.formula, /^SUM\(D3:D8\)$/)
})

const weeks = ganttWeeks()
const argb = (c) => c.fill?.fgColor?.argb
const weekCol = (monday) => 4 + weeks.findIndex((w) => w.monday.getTime() === parseDate(monday).getTime())

test('Gantt: weeks 16/11/2026 → 01/03/2027 with labels', () => {
  assert.equal(weeks.length, 16)
  assert.match(gantt.getRow(2).getCell(4).value, /^Tuần \d+ \(16\/11\)$/)
  assert.match(gantt.getRow(2).getCell(3 + weeks.length).value, /\(01\/03\)$/)
})

test('Gantt: filled in overlapping week, empty elsewhere, colored by status', () => {
  const t = WBS.find((x) => x.no === '1.1') // 20/11/2026 (tuần 16/11), Hoàn thành
  const r = rowByNo(gantt, t.no)
  assert.equal(argb(r.getCell(weekCol('16/11/2026'))), STATUS_FILL[t.status])
  assert.notEqual(argb(r.getCell(weekCol('01/03/2027'))), STATUS_FILL[t.status])
  assert.equal(r.getCell(weekCol('01/03/2027')).fill?.fgColor?.argb, undefined)
  assert.equal(r.getCell(weekCol('23/11/2026')).fill?.fgColor?.argb, undefined)
  const plan = WBS.find((x) => x.status === 'Kế hoạch')
  const mon = new Date(parseDate(plan.start).getTime() - ((parseDate(plan.start).getUTCDay() + 6) % 7) * 86400000)
  const col = 4 + weeks.findIndex((w) => w.monday.getTime() === mon.getTime())
  assert.equal(argb(rowByNo(gantt, plan.no).getCell(col)), STATUS_FILL['Kế hoạch'])
})

test('early phase-6 rows: done status, planned dates kept in F–H, actual dates in the note, Gantt bar on the actual weeks', () => {
  const t = WBS.find((x) => x.no === '6.1') // kế hoạch 11/12–18/12, thực tế ghi nhận 05/12–07/12/2026
  assert.ok(t.actual)
  const r = rowByNo(main, t.no)
  assert.equal(r.getCell(9).value, 'Hoàn thành')
  assert.equal(r.getCell(10).value, `Tiến độ thực tế ghi nhận: ${t.actualStart} – ${t.actualEnd}`)
  const g = rowByNo(gantt, t.no)
  assert.equal(argb(g.getCell(weekCol('30/11/2026'))), STATUS_FILL['Hoàn thành'])
  const ip = WBS.find((x) => x.no === '6.9')
  assert.equal(rowByNo(main, ip.no).getCell(9).value, 'Đang làm')
  assert.equal(rowByNo(main, ip.no).getCell(10).value, `Tiến độ thực tế ghi nhận: đang làm từ ${ip.actualStart}`)
  assert.equal(argb(rowByNo(gantt, ip.no).getCell(weekCol('14/12/2026'))), STATUS_FILL['Đang làm'])
  assert.equal(argb(g.getCell(weekCol('14/12/2026'))), undefined)
  assert.equal(rowByNo(main, 'VI').getCell(9).value, 'Đang làm')
  assert.equal(argb(rowByNo(gantt, 'VI').getCell(weekCol('14/12/2026'))), STATUS_FILL['Đang làm'])
})

test('Gantt: Tết highlighted with note', () => {
  assert.equal(argb(gantt.getRow(2).getCell(weekCol('08/02/2027'))), TET_FILL)
  let tetRow
  gantt.eachRow((r) => {
    if (r.getCell(2).value === 'Nghỉ Tết Đinh Mùi') tetRow ??= r
  })
  assert.ok(tetRow)
  assert.equal(argb(tetRow.getCell(weekCol('08/02/2027'))), TET_FILL)
})

const text = await extractText(tmp)

test('text has no forbidden words, has project and all members', () => {
  assert.deepEqual(FORBIDDEN.filter((w) => text.includes(w)), [])
  assert.ok(text.includes(PROJECT.name))
  for (const m of MEMBERS) assert.ok(text.includes(m.name), m.name)
})

// Hợp lệ: "phân công công việc" (tiêu đề theo yêu cầu), "song song" (từ láy).
const ALLOWED_REPEATS = new Set(['công công', 'song song'])

test('no repeated words', () => {
  const hits = [...text.matchAll(/(?<![\p{L}\p{N}])([\p{L}\p{N}]+)[ \t]+\1(?![\p{L}\p{N}])/giu)].map((m) => m[0].toLowerCase()).filter((h) => !ALLOWED_REPEATS.has(h))
  assert.deepEqual(hits, [])
})
