// Slide 6–7: chi phí (tổng dự toán, cơ cấu theo nhóm, SPI/CPI) và nhân lực (ma trận RACI thành viên × giai đoạn).
import { PROJECT, MEMBERS, BUDGET, budgetTotal, budgetByGroup, budgetContingency, evm } from '../project.mjs'
import { formatVnd } from '../../lib/format.mjs'
import { REAL_PHASES, raciOf } from '../report/data.mjs'
import { C, AREA, millions, dec } from './kit.mjs'

export function budget(s) {
  s.title()
  const total = budgetTotal()
  const e = evm()
  const pw = 9.0
  s.shape(AREA.x, AREA.y, pw, 4.6, { geom: 'roundRect', radius: 6000, fill: C.indigo })
  s.text(AREA.x + 0.5, AREA.y + 0.4, pw - 1.0, 0.8, 'Tổng dự toán', { size: 16, color: C.indigo100 })
  s.text(AREA.x + 0.5, AREA.y + 1.2, pw - 1.0, 1.5, formatVnd(total), { size: 28, bold: true, color: C.white, anchor: 'ctr' })
  s.text(AREA.x + 0.5, AREA.y + 2.85, pw - 1.0, 1.4, `Gồm dự phòng ${BUDGET.contingencyPct}% (${formatVnd(budgetContingency())})`, { size: 13, color: C.indigo100 })

  const ey = AREA.y + 5.0
  s.shape(AREA.x, ey, pw, AREA.bottom - ey, { geom: 'roundRect', radius: 6000, fill: C.bg, line: C.line })
  s.text(AREA.x + 0.5, ey + 0.3, pw - 1.0, 0.8, `EVM tại ${PROJECT.reportDate}`, { size: 16, bold: true, color: C.ink })
  const tile = (x, label, v) => {
    s.shape(x, ey + 1.25, 3.75, 2.6, { geom: 'roundRect', radius: 8000, fill: C.white, line: C.indigo100 })
    s.text(x, ey + 1.4, 3.75, 0.7, label, { size: 14, color: C.muted, align: 'ctr' })
    s.text(x, ey + 2.05, 3.75, 1.4, dec(v), { size: 30, bold: true, color: v >= 1 ? C.green : C.red, align: 'ctr', anchor: 'ctr' })
  }
  tile(AREA.x + 0.5, 'SPI (tiến độ)', e.SPI)
  tile(AREA.x + 4.75, 'CPI (chi phí)', e.CPI)
  s.text(AREA.x + 0.5, ey + 4.1, pw - 1.0, 1.9, `PV = ${millions(e.PV)} · EV = ${millions(e.EV)} · AC = ${millions(e.AC)} (gồm tăng ca ${millions(e.overtime)}, lấy từ dự phòng)`, { size: 13, color: C.text })

  const rx = 10.6
  s.text(rx, AREA.y, AREA.x + AREA.w - rx, 0.75, 'Cơ cấu chi phí theo nhóm', { size: 16, bold: true, color: C.indigoDark, anchor: 'ctr' })
  const rows = [...budgetByGroup(), { group: `Dự phòng ${BUDGET.contingencyPct}%`, amount: budgetContingency(), reserve: true }]
  const max = Math.max(...rows.map((r) => r.amount))
  const top = AREA.y + 1.0
  const rowH = (AREA.bottom - top) / rows.length
  const bx = 16.3
  const bmax = 4.7
  rows.forEach((r, i) => {
    const y = top + i * rowH
    s.text(rx, y, bx - rx - 0.2, rowH, r.group, { size: 15, color: C.ink, anchor: 'ctr' })
    const w = Math.max(0.08, (bmax * r.amount) / max)
    s.shape(bx, y + (rowH - 0.6) / 2, w, 0.6, { fill: r.reserve ? C.amber : C.indigo })
    s.text(bx + w + 0.15, y, AREA.x + AREA.w - (bx + w + 0.15), rowH, `${millions(r.amount)} · ${Math.round((100 * r.amount) / total)}%`, { size: 14, bold: true, color: C.text, anchor: 'ctr' })
  })
}

const RACI_STYLE = {
  R: { fill: C.green50, color: C.green },
  A: { fill: C.indigo100, color: C.indigoDark },
  C: { fill: C.amber50, color: C.amber },
  I: { fill: C.white, color: C.muted },
}

export function raci(s) {
  s.title()
  const first = 5.1
  const col = (AREA.w - first) / REAL_PHASES.length
  const header = [{ text: 'Thành viên', align: 'l', fill: C.indigoDark }, ...REAL_PHASES.map((p) => ({
    text: `GĐ ${p.no}`, align: 'ctr', fill: p.status === 'Hoàn thành' ? C.indigoDark : C.text,
  }))]
  const body = MEMBERS.map((m) => [
    { text: m.short, bold: true, color: C.ink, fill: C.bg, size: 15 },
    ...REAL_PHASES.map((p) => {
      const v = raciOf(m, p.no)
      return { text: v, align: 'ctr', bold: v !== 'I', size: 15, ...RACI_STYLE[v[0]] }
    }),
  ])
  s.table(AREA.x, AREA.y + 0.1, AREA.w, 0, [header, ...body], {
    size: 14, headerColor: C.white, colWidths: [first, ...REAL_PHASES.map(() => col)], rowHeights: [0.95, ...MEMBERS.map(() => 1.2)],
  })
  const ly = AREA.y + 0.1 + 0.95 + 1.2 * MEMBERS.length + 0.45
  const legend = [['R', 'Thực hiện'], ['A', 'Giải trình (PM)'], ['C', 'Review'], ['I', 'Được thông báo']]
  const lw = AREA.w / legend.length
  legend.forEach(([k, label], i) => {
    const x = AREA.x + i * lw
    s.shape(x, ly, 0.9, 0.8, { geom: 'roundRect', radius: 15000, ...RACI_STYLE[k], line: C.line, text: k, size: 15, bold: true, align: 'ctr', anchor: 'ctr', inset: 0 })
    s.text(x + 1.1, ly, lw - 1.3, 0.8, label, { size: 15, color: C.text, anchor: 'ctr' })
  })
  s.text(AREA.x, ly + 1.15, AREA.w, 0.9, 'Cột GĐ đậm màu: giai đoạn đã hoàn thành. Mỗi vai trò có một người dự phòng để giảm rủi ro vắng mặt.', { size: 14, color: C.muted, anchor: 'ctr' })
}
