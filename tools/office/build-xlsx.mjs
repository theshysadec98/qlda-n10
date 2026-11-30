// Sinh Nhom_10_Phan_cong.xlsx từ content/ (WBS, PHASES, MEMBERS): đọc template gốc, giữ hàng tiêu đề + style, ghi lại dữ liệu.
// Sheet 1 (Phan_cong): bảng phân công (ngày kế hoạch; hạng mục làm sớm ghi ngày thực tế ở cột Ghi chú); "Tổng hợp": đếm bằng công thức COUNTIFS;
// "Gantt": tô màu theo tuần theo trạng thái (hạng mục làm sớm tô theo ngày thực tế).
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadWorkbook, saveWorkbook } from './lib/xlsx.mjs'
import { parseDate, formatDate } from './lib/format.mjs'
import { ORIGINALS, TARGETS } from './lib/paths.mjs'
import { PROJECT, MEMBERS, PHASES, WBS } from './content/project.mjs'
import { WEEKLY_MEETINGS } from './content/weekly.mjs'

export const STATUSES = ['Hoàn thành', 'Đang làm', 'Kế hoạch']
export const STATUS_FILL = { 'Hoàn thành': 'FFC6EFCE', 'Đang làm': 'FFFFEB9C', 'Kế hoạch': 'FFD9D9D9' }
export const TET_FILL = 'FFF8CBAD'
const GROUP_FILL = 'FFD9E2F3'
const HEADER_ROW = 2
const FIRST_ROW = 3
const DATE_FMT = 'dd/mm/yyyy'
const DAY = 86400000
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
const FONT = { name: 'Times New Roman', size: 12 }
const BORDER = Object.fromEntries(['left', 'right', 'top', 'bottom'].map((k) => [k, { style: 'thin', color: { argb: 'FF000000' } }]))
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } })

const taskPhases = PHASES.filter((p) => p.no != null)
const tet = PHASES.find((p) => p.no == null)

/** Số tuần ISO của ngày d (UTC). */
export function isoWeek(d) {
  const t = new Date(d.getTime() + (3 - ((d.getUTCDay() + 6) % 7)) * DAY)
  const jan4 = new Date(Date.UTC(t.getUTCFullYear(), 0, 4))
  return 1 + Math.round(((t - jan4) / DAY - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7)
}

/** Gantt chạy từ tuần chứa 16/11/2026 đến tuần chứa 01/03/2027. */
export const GANTT_FIRST = '16/11/2026'
export const GANTT_LAST = '01/03/2027'
export function ganttWeeks() {
  const weeks = []
  for (let m = parseDate(GANTT_FIRST); m <= parseDate(GANTT_LAST); m = new Date(m.getTime() + 7 * DAY)) {
    const end = new Date(m.getTime() + 6 * DAY)
    const fullTet = !!tet && m >= parseDate(tet.start) && new Date(m.getTime() + 4 * DAY) <= parseDate(tet.end)
    weeks.push({ monday: m, end, label: `Tuần ${isoWeek(m)} (${formatDate(m).slice(0, 5)})`, fullTet })
  }
  return weeks
}
const overlaps = (w, start, end) => parseDate(start) <= w.end && parseDate(end) >= w.monday

/** Ghi chú của dòng WBS; hạng mục có tiến độ thực tế ghi nhận thêm ngày thực tế (ngày trong các cột F–H vẫn là kế hoạch). */
export const noteOf = (t) => [t.note, t.actual ? `Tiến độ thực tế ghi nhận: ${t.actualEnd ? `${t.actualStart} – ${t.actualEnd}` : `đang làm từ ${t.actualStart}`}` : ''].filter(Boolean).join('; ')

/** Chiều cao hàng ước lượng theo số dòng sau khi wrap. */
function rowHeight(cells) {
  const lines = Math.max(1, ...cells.map(([text, width]) => Math.ceil(String(text ?? '').length / (width * 0.95))))
  return Math.max(18, lines * 16 + 4)
}

function buildMain(wb) {
  const ws = wb.worksheets[0]
  const widths = [7, 34, 62, 22, 22, 14, 14, 14, 14, 30]
  const hdr = Array.from({ length: 10 }, (_, i) => structuredClone(ws.getRow(HEADER_ROW).getCell(i + 1).style))
  const headerH = ws.getRow(HEADER_ROW).height
  ws.spliceRows(FIRST_ROW, Math.max(ws.rowCount - HEADER_ROW, 0))
  widths.forEach((w, i) => (ws.getColumn(i + 1).width = w))

  ws.mergeCells('A1:J1')
  const title = ws.getCell('A1')
  title.value = `${PROJECT.name} – Bảng phân công công việc (cập nhật ${PROJECT.reportDate})`
  title.font = { ...FONT, bold: true, size: 14 }
  title.alignment = { horizontal: 'center', vertical: 'middle' }
  ws.getRow(1).height = 28
  ws.getRow(HEADER_ROW).height = headerH ?? 30
  hdr.forEach((s, i) => (ws.getRow(HEADER_ROW).getCell(i + 1).style = s))

  let r = FIRST_ROW
  const put = (values, group) => {
    const row = ws.getRow(r)
    values.forEach((v, i) => {
      const c = row.getCell(i + 1)
      c.value = v ?? null
      const isDate = i >= 5 && i <= 7
      c.style = { // gán object mới: style của cell nạp từ template được dùng chung giữa các cell
        font: { ...FONT, bold: group },
        border: BORDER,
        alignment: { horizontal: i === 0 || isDate || i === 8 ? 'center' : 'left', vertical: 'middle', wrapText: true },
        ...(isDate ? { numFmt: DATE_FMT } : {}),
        ...(group ? { fill: fill(GROUP_FILL) } : {}),
      }
    })
    row.height = rowHeight(values.map((v, i) => [i === 1 || i === 2 || i === 9 ? v : '', widths[i]]))
    r++
  }
  const dateOf = (s) => (s ? parseDate(s) : null)
  for (const p of taskPhases) {
    put([ROMAN[p.no - 1], p.name, null, null, null, dateOf(p.start), null, dateOf(p.end), p.status, null], true)
    for (const t of WBS.filter((x) => x.phase === p.no)) {
      put([t.no, t.task, t.detail, t.owner, t.reviewer, dateOf(t.start), dateOf(t.reviewAt), dateOf(t.end), t.status, noteOf(t)], false)
    }
  }
  const last = r - 1
  ws._rows.length = last // bỏ các hàng trống còn style của template
  ws.views = [{ state: 'frozen', ySplit: HEADER_ROW, xSplit: 2, topLeftCell: 'C3', showGridLines: true }]
  ws.autoFilter = `A${HEADER_ROW}:J${last}`
  for (let i = FIRST_ROW; i <= last; i++) {
    ws.getCell(`I${i}`).dataValidation = {
      type: 'list', allowBlank: true, showErrorMessage: true, errorTitle: 'Trạng thái',
      error: `Chọn một trong: ${STATUSES.join(', ')}`, formulae: [`"${STATUSES.join(',')}"`],
    }
  }
  ws.addConditionalFormatting({
    ref: `I${FIRST_ROW}:I${last}`,
    rules: STATUSES.map((s, i) => ({
      type: 'cellIs', operator: 'equal', formulae: [`"${s}"`], priority: i + 1,
      style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: STATUS_FILL[s] }, fgColor: { argb: STATUS_FILL[s] } } },
    })),
  })
  ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: `${HEADER_ROW}:${HEADER_ROW}`, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } }
  return { ws, last }
}

function buildSummary(wb, main) {
  const ws = wb.addWorksheet('Tổng hợp')
  const sheet = `'${main.ws.name}'`
  const range = (col) => `${sheet}!$${col}$${FIRST_ROW}:$${col}$${main.last}`
  ;[6, 26, 32, 14, 14, 14, 14].forEach((w, i) => (ws.getColumn(i + 1).width = w))
  ws.mergeCells('A1:G1')
  ws.getCell('A1').value = `${PROJECT.team} – Tổng hợp số đầu việc theo thành viên và trạng thái (cập nhật ${PROJECT.reportDate})`
  ws.getCell('A1').font = { ...FONT, bold: true, size: 14 }
  ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
  ws.getRow(1).height = 36
  const style = (c, bold, center) => {
    c.font = { ...FONT, bold }
    c.border = BORDER
    c.alignment = { horizontal: center ? 'center' : 'left', vertical: 'middle', wrapText: true }
  }
  ;['STT', 'Thành viên', 'Vai trò', ...STATUSES, 'Tổng'].forEach((h, i) => {
    const c = ws.getCell(2, i + 1)
    c.value = h
    style(c, true, true)
    c.fill = fill(GROUP_FILL)
  })
  ws.getRow(2).height = 24
  MEMBERS.forEach((m, i) => {
    const rr = 3 + i
    const counts = STATUSES.map((s) => WBS.filter((t) => t.owner === m.name && t.status === s).length)
    ;[i + 1, m.name, m.role].forEach((v, c) => {
      const cell = ws.getCell(rr, c + 1)
      cell.value = v
      style(cell, false, c === 0)
    })
    STATUSES.forEach((s, k) => {
      const col = String.fromCharCode(68 + k)
      const cell = ws.getCell(rr, 4 + k)
      cell.value = { formula: `COUNTIFS(${range('D')},$B${rr},${range('I')},${col}$2)`, result: counts[k] }
      style(cell, false, true)
    })
    const tot = ws.getCell(rr, 7)
    tot.value = { formula: `SUM(D${rr}:F${rr})`, result: counts.reduce((a, b) => a + b, 0) }
    style(tot, true, true)
    ws.getRow(rr).height = 22
  })
  const tr = 3 + MEMBERS.length
  ws.mergeCells(`A${tr}:C${tr}`)
  for (let c = 1; c <= 7; c++) {
    const cell = ws.getCell(tr, c)
    if (c === 1) cell.value = 'Tổng cộng'
    style(cell, true, true)
    cell.fill = fill(GROUP_FILL)
    if (c >= 4) {
      const col = String.fromCharCode(64 + c)
      const result = c === 7 ? WBS.length : WBS.filter((t) => t.status === STATUSES[c - 4]).length
      cell.value = { formula: `SUM(${col}3:${col}${tr - 1})`, result }
    }
  }
  ws.getRow(tr).height = 22
  ws.getCell(`A${tr + 2}`).value = `Số liệu đếm bằng công thức COUNTIFS trên sheet ${main.ws.name}, tự cập nhật khi đổi trạng thái đầu việc.`
  ws.mergeCells(`A${tr + 2}:G${tr + 2}`)
  ws.getCell(`A${tr + 2}`).font = { ...FONT, italic: true }
  ws.getCell(`A${tr + 2}`).alignment = { wrapText: true, vertical: 'top' }
  ws.getRow(tr + 2).height = 36
  ws.views = [{ state: 'frozen', ySplit: 2 }]
  ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
}

function buildGantt(wb) {
  const ws = wb.addWorksheet('Gantt')
  const weeks = ganttWeeks()
  const nCols = 3 + weeks.length
  ;[7, 40, 22].forEach((w, i) => (ws.getColumn(i + 1).width = w))
  weeks.forEach((_, i) => (ws.getColumn(4 + i).width = 11))
  ws.mergeCells(1, 1, 1, nCols)
  const t = ws.getCell('A1')
  t.value = `${PROJECT.name} – Tiến độ theo tuần, ${GANTT_FIRST} đến ${GANTT_LAST} (cập nhật ${PROJECT.reportDate})`
  t.font = { ...FONT, bold: true, size: 14 }
  t.alignment = { horizontal: 'center', vertical: 'middle' }
  ws.getRow(1).height = 28
  const base = (c, bold, center = false) => {
    c.font = { ...FONT, bold, size: 11 }
    c.border = BORDER
    c.alignment = { horizontal: center ? 'center' : 'left', vertical: 'middle', wrapText: true }
  }
  ;['STT', 'Công việc', 'Người thực hiện', ...weeks.map((w) => w.label)].forEach((h, i) => {
    const c = ws.getCell(2, i + 1)
    c.value = h
    base(c, true, true)
    c.fill = fill(i >= 3 && weeks[i - 3].fullTet ? TET_FILL : GROUP_FILL)
  })
  ws.getRow(2).height = 34
  let r = 3
  const line = (no, name, owner, start, end, status, bold, tetRow = false) => {
    ;[no, name, owner].forEach((v, i) => {
      const c = ws.getCell(r, i + 1)
      c.value = v
      base(c, bold, i === 0)
      if (bold) c.fill = fill(GROUP_FILL)
    })
    const firstHit = weeks.findIndex((x) => overlaps(x, start, end))
    weeks.forEach((w, i) => {
      const c = ws.getCell(r, 4 + i)
      base(c, false, true)
      if (overlaps(w, start, end)) c.fill = fill(tetRow ? TET_FILL : STATUS_FILL[status])
      else if (w.fullTet) c.fill = fill('FFFDE9E0')
      if (tetRow && i === firstHit) c.value = 'Nghỉ Tết'
    })
    ws.getRow(r).height = rowHeight([[name, 40]])
    r++
  }
  for (const p of PHASES) {
    if (p.no == null) {
      line('', p.name, 'Cả nhóm', p.start, p.end, null, true, true)
      continue
    }
    line(ROMAN[p.no - 1], p.name, '', p.start, p.end, p.status, true)
    for (const x of WBS.filter((q) => q.phase === p.no)) line(x.no, x.task, x.owner, x.actualStart ?? x.start, x.actualEnd ?? x.end, x.status, false)
  }
  r++
  ;[...STATUSES.map((s) => [STATUS_FILL[s], s]), [TET_FILL, `${tet.name} (${tet.start} – ${tet.end})`]].forEach(([argb, label]) => {
    ws.getCell(r, 2).value = label
    ws.getCell(r, 2).font = { ...FONT, size: 11 }
    ws.getCell(r, 3).fill = fill(argb)
    ws.getCell(r, 3).border = BORDER
    r++
  })
  ws.views = [{ state: 'frozen', xSplit: 3, ySplit: 2, topLeftCell: 'D3' }]
  ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '2:2' }
}

/** Sheet "Biên bản họp": việc cần làm sau họp lần 2 (29/11) và lần 3 (05/12), trạng thái lấy từ WBS. */
function buildMeetings(wb) {
  const ws = wb.addWorksheet('Biên bản họp')
  ;[8, 14, 8, 60, 24, 24, 14, 14].forEach((w, i) => (ws.getColumn(i + 1).width = w))
  ws.mergeCells('A1:H1')
  ws.getCell('A1').value = `${PROJECT.team} – Việc cần làm sau các buổi họp tuần (cập nhật ${PROJECT.reportDate})`
  ws.getCell('A1').font = { ...FONT, bold: true, size: 14 }
  ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' }
  ws.getRow(1).height = 28
  const put = (r, values, head) =>
    values.forEach((v, i) => {
      const c = ws.getCell(r, i + 1)
      c.value = v
      c.font = { ...FONT, bold: head }
      c.border = BORDER
      c.alignment = { horizontal: head || i < 3 || i >= 6 ? 'center' : 'left', vertical: 'middle', wrapText: true }
      if (head) c.fill = fill(GROUP_FILL)
    })
  put(2, ['Lần họp', 'Ngày họp', 'Mã WBS', 'Việc cần làm', 'Người thực hiện', 'Người review', 'Hạn', 'Trạng thái'], true)
  ws.getRow(2).height = 24
  let r = 3
  for (const m of WEEKLY_MEETINGS) {
    for (const t of m.next) {
      put(r, [m.no, m.date, t.no, t.task, t.owner, t.reviewer, parseDate(t.end), t.status], false)
      ws.getCell(r, 7).numFmt = DATE_FMT
      ws.getRow(r).height = rowHeight([[t.task, 60]])
      r++
    }
  }
  ws.views = [{ state: 'frozen', ySplit: 2 }]
  ws.autoFilter = `A2:H${r - 1}`
  ws.addConditionalFormatting({
    ref: `H3:H${r - 1}`,
    rules: STATUSES.map((s, i) => ({
      type: 'cellIs', operator: 'equal', formulae: [`"${s}"`], priority: i + 1,
      style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: STATUS_FILL[s] }, fgColor: { argb: STATUS_FILL[s] } } },
    })),
  })
  ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '2:2' }
}

/** Build từ template gốc, ghi ra outPath (mặc định TARGETS.xlsx). */
export async function buildXlsx(outPath = TARGETS.xlsx) {
  const wb = await loadWorkbook(ORIGINALS.xlsx)
  const main = buildMain(wb)
  buildSummary(wb, main)
  buildGantt(wb)
  buildMeetings(wb)
  wb.calcProperties = { fullCalcOnLoad: true }
  await saveWorkbook(wb, outPath)
  return outPath
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Đã ghi ${await buildXlsx(process.argv[2] ? path.resolve(process.argv[2]) : TARGETS.xlsx)}`)
}
