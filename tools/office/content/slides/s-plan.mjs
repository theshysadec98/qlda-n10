// Slide 4–5: tổng quan (lưới 13 phân hệ + 6 vai trò) và kế hoạch (timeline 10 giai đoạn, phần GĐ 6 làm sớm, mốc Tết, mốc "Hôm nay").
import { PROJECT, MODULES, ROLES, ADMIN_MODULE, PHASES } from '../project.mjs'
import { parseDate } from '../../lib/format.mjs'
import { REAL_PHASES, wbsInPhase } from '../report/data.mjs'
import { C, AREA } from './kit.mjs'

export function overview(s) {
  s.title()
  const left = { x: AREA.x, w: 16.4 }
  const right = { x: 17.8, w: AREA.x + AREA.w - 17.8 }
  const head = (x, w, text) => s.text(x, AREA.y, w, 0.75, text, { size: 16, bold: true, color: C.indigoDark, anchor: 'ctr' })
  head(left.x, left.w, `${MODULES.length} phân hệ nghiệp vụ`)
  head(right.x, right.w, `${ROLES.length} vai trò người dùng`)

  const top = AREA.y + 0.95
  const cols = 3
  const rows = Math.ceil((MODULES.length + 1) / cols)
  const gx = 0.3
  const gy = 0.25
  const w = (left.w - gx * (cols - 1)) / cols
  const h = (AREA.bottom - top - gy * (rows - 1)) / rows
  const cell = (i) => ({ x: left.x + (i % cols) * (w + gx), y: top + Math.floor(i / cols) * (h + gy) })
  MODULES.forEach((m, i) => {
    const { x, y } = cell(i)
    s.shape(x, y, w, h, { geom: 'roundRect', radius: 10000, fill: C.indigo50, line: C.indigo100 })
    s.shape(x + 0.25, y + (h - 0.85) / 2, 0.85, 0.85, { geom: 'ellipse', fill: C.indigo, text: String(i + 1), size: 12, bold: true, color: C.white, align: 'ctr', anchor: 'ctr', inset: 0 })
    s.text(x + 1.25, y, w - 1.35, h, m.label, { size: 15, bold: true, color: C.ink, anchor: 'ctr' })
  })
  const a = cell(MODULES.length)
  s.shape(a.x, a.y, w, h, { geom: 'roundRect', radius: 10000, fill: C.white, line: C.slate300, text: `+ ${ADMIN_MODULE.label}`, size: 15, color: C.muted, anchor: 'ctr', align: 'ctr' })

  const rh = (AREA.bottom - top - 0.2 * (ROLES.length - 1)) / ROLES.length
  ROLES.forEach((r, i) => {
    const y = top + i * (rh + 0.2)
    s.shape(right.x, y, right.w, rh, { geom: 'roundRect', radius: 10000, fill: C.bg, line: C.line })
    s.shape(right.x, y + 0.2, 0.18, rh - 0.4, { fill: C.indigo })
    s.text(right.x + 0.55, y, right.w - 0.8, rh, r.label, { size: 16, bold: true, color: C.ink, anchor: 'ctr' })
  })
}

const day = 86400000
const short = (d) => d.slice(0, 5)

export function timeline(s) {
  s.title()
  const t0 = parseDate(PROJECT.start).getTime()
  const days = (parseDate(PROJECT.end).getTime() - t0) / day + 1
  const x0 = 9.0
  const x1 = AREA.x + AREA.w - 0.1
  const X = (date, endOfDay = false) => x0 + ((parseDate(date).getTime() - t0) / day + (endOfDay ? 1 : 0)) * ((x1 - x0) / days)
  const top = 3.1
  const bottom = 12.75
  const rowH = (bottom - top) / REAL_PHASES.length

  // Nền: dải Tết, vạch tháng, nhãn tháng
  const tet = PHASES.find((p) => p.no == null)
  s.shape(X(tet.start), 2.95, X(tet.end, true) - X(tet.start), bottom - 2.95, { fill: C.amber50 })
  s.text(X(tet.start) - 0.3, 2.3, X(tet.end, true) - X(tet.start) + 0.6, 0.6, 'Tết', { size: 12, bold: true, color: C.amber, align: 'ctr', anchor: 'ctr' })
  for (const m of ['01/12/2026', '01/01/2027', '01/02/2027']) {
    s.line(X(m), 2.95, X(m), bottom, { color: C.line, width: 9525 })
    s.text(X(m) - 0.9, 2.3, 1.8, 0.6, m.slice(3), { size: 11, color: C.muted, align: 'ctr', anchor: 'ctr' })
  }

  REAL_PHASES.forEach((p, i) => {
    const y = top + i * rowH
    const done = p.status === 'Hoàn thành'
    if (i % 2 === 0) s.shape(AREA.x, y, x0 - AREA.x - 0.2, rowH, { fill: C.bg })
    s.text(AREA.x + 0.15, y, 0.6, rowH, String(p.no), { size: 13, bold: true, color: C.indigo, anchor: 'ctr' })
    s.text(AREA.x + 0.75, y, x0 - AREA.x - 1.0, rowH, p.name, { size: 13, color: C.ink, anchor: 'ctr' })
    const bx = X(p.start)
    const bw = X(p.end, true) - bx
    s.shape(bx, y + (rowH - 0.5) / 2, bw, 0.5, { geom: 'roundRect', radius: 30000, fill: done ? C.indigo : C.slate300 })
    const label = `${short(p.start)} – ${short(p.end)}`
    const lw = 2.8
    // Nhãn của giai đoạn đã xong đặt sau vạch "Hôm nay" để không bị vạch cắt ngang.
    const lx = Math.max(bx + bw, done ? X(PROJECT.reportDate, true) : 0) + 0.15
    const after = lx + lw <= x1
    s.text(after ? lx : bx - 0.15 - lw, y, lw, rowH, label, { size: 11, color: done ? C.indigoDark : C.muted, anchor: 'ctr', align: after ? 'l' : 'r' })
    // Phần đã làm sớm của giai đoạn đang làm: thanh xanh theo ngày thực tế (sớm nhất – muộn nhất) và nhãn số hạng mục.
    // chỉ phần làm trước ngày bắt đầu kế hoạch của giai đoạn (giai đoạn 1 có tiến độ thực tế của 1.3 nhưng không "làm sớm")
    const early = wbsInPhase(p.no).filter((r) => r.actual && parseDate(r.actualStart) < parseDate(p.start))
    if (early.length) {
      const t = (d) => parseDate(d).getTime()
      const es = early.map((r) => r.actualStart).sort((a, b) => t(a) - t(b))[0]
      const ee = early.map((r) => r.actualEnd ?? PROJECT.reportDate).sort((a, b) => t(b) - t(a))[0]
      s.shape(X(es), y + (rowH - 0.5) / 2, X(ee, true) - X(es), 0.5, { geom: 'roundRect', radius: 30000, fill: C.green })
      s.text(lx + lw + 0.1, y, x1 - (lx + lw + 0.1), rowH, `${early.filter((r) => r.actualEnd).length} xong · ${early.filter((r) => !r.actualEnd).length} đang làm`, { size: 11, bold: true, color: C.green, anchor: 'ctr' })
    }
  })

  const today = X(PROJECT.reportDate, true)
  s.line(today, 2.75, today, bottom + 0.1, { color: C.red, width: 22225 })
  s.text(today + 0.1, 2.3, 2.1, 0.6, 'Hôm nay', { size: 11, bold: true, color: C.red, anchor: 'ctr' })

  // Chú giải
  const ly = bottom + 0.3
  const item = (x, swatch, label, w) => {
    swatch(x)
    s.text(x + 0.75, ly - 0.1, w, 0.65, label, { size: 13, color: C.text, anchor: 'ctr' })
  }
  item(AREA.x, (x) => s.shape(x, ly + 0.05, 0.6, 0.35, { geom: 'roundRect', radius: 30000, fill: C.indigo }), 'Hoàn thành', 2.6)
  item(4.4, (x) => s.shape(x, ly + 0.05, 0.6, 0.35, { geom: 'roundRect', radius: 30000, fill: C.slate300 }), 'Kế hoạch', 2.4)
  item(7.6, (x) => s.shape(x, ly + 0.05, 0.6, 0.35, { geom: 'roundRect', radius: 30000, fill: C.green }), 'Làm sớm', 2.4)
  item(10.9, (x) => s.shape(x, ly, 0.6, 0.45, { fill: C.amber50, line: C.amber }), `Nghỉ Tết ${short(tet.start)} – ${short(tet.end)}`, 5.6)
  item(17.6, (x) => s.line(x + 0.3, ly - 0.05, x + 0.3, ly + 0.5, { color: C.red, width: 22225 }), `Hôm nay ${PROJECT.reportDate}`, 4.6)
}
