// Slide 8–10: kiến trúc đã xây dựng (vẽ bằng hình pptx, cùng nội dung sơ đồ kiến trúc của báo cáo) + chip công nghệ;
// demo luồng chính (6 bước + 2 ảnh prototype); quản lý rủi ro (top 5 theo điểm).
import path from 'node:path'
import { TECH_STACK, DEMO, RISKS, BACKEND, topRisks, riskLevel } from '../project.mjs'
import { readEndpoints } from '../report/data.mjs'
import { C, AREA } from './kit.mjs'

export function architecture(s) {
  s.title()
  const top = AREA.y
  const bottom = 8.2
  const group = (x, w, label) => {
    s.shape(x, top, w, bottom - top, { geom: 'roundRect', radius: 4000, fill: C.bg, line: C.slate300 })
    s.text(x + 0.2, top + 0.08, w - 0.4, 0.65, label, { size: 12, bold: true, color: C.text, anchor: 'ctr' })
  }
  const node = (x, y, w, h, name, sub, strong = false, size = 12) =>
    s.shape(x, y, w, h, {
      geom: 'roundRect', radius: 10000, fill: strong ? 'C7D2FE' : C.indigo100, line: C.indigo, align: 'ctr', anchor: 'ctr', inset: 0.06,
      text: [{ text: name, size, bold: true, color: C.indigoDark }, ...(sub ? [{ text: sub, size: 10, color: C.text }] : [])],
    })
  const arrow = (x1, y, x2, label) => {
    s.line(x1, y, x2, y, { color: C.text, arrow: 'end' })
    s.text(x1 - 0.1, y + 0.08, x2 - x1 + 0.2, 0.5, label, { size: 10, color: C.ink, align: 'ctr', anchor: 't' })
  }

  // Máy khách
  const cl = { x: AREA.x, w: 3.7 }
  group(cl.x, cl.w, 'Máy khách')
  node(cl.x + 0.15, 3.15, cl.w - 0.3, 1.45, 'Web SPA', 'React · mock / http')
  node(cl.x + 0.15, 4.85, cl.w - 0.3, 1.45, 'Điện thoại', 'check-in, vé QR')
  node(cl.x + 0.15, 6.55, cl.w - 0.3, 1.45, 'Mô phỏng IoT', 'POST /readings')

  // Backend: một ứng dụng Spring Boot, 14 package (đọc từ mã nguồn, cùng thứ tự với sơ đồ trong báo cáo)
  const api = { x: 5.75, w: 13.9 }
  group(api.x, api.w, `smart-event-api · ${BACKEND.stack} · modular monolith`)
  node(api.x + 0.2, 3.1, api.w - 0.4, 1.0, 'REST /api/v1 · Spring Security + JWT · @PreAuthorize · ProblemDetail', '', true, 11)
  const mods = readEndpoints().map((m) => m.module)
  const cols = 7
  const gap = 0.12
  const mw = (api.w - 0.4 - gap * (cols - 1)) / cols
  mods.forEach((m, i) => node(api.x + 0.2 + (i % cols) * (mw + gap), 4.3 + Math.floor(i / cols) * 1.05, mw, 0.92, m, '', false, 10))
  node(api.x + 0.2, 6.55, api.w - 0.4, 1.45, 'common', 'Constants · DateRanges · Permissions, Scope · xử lý lỗi', true, 11)

  // Dữ liệu
  const db = { x: 20.8, w: AREA.x + AREA.w - 20.8 }
  group(db.x, db.w, 'Dữ liệu')
  node(db.x + 0.15, 3.15, db.w - 0.3, 2.1, 'PostgreSQL 16', `Flyway V0–V${BACKEND.migrations - 1}`)
  node(db.x + 0.15, 5.6, db.w - 0.3, 2.4, 'seed.json', 'dữ liệu mẫu dùng chung với SPA')

  arrow(cl.x + cl.w, 3.6, api.x, 'REST')
  arrow(api.x + api.w, 3.6, db.x, 'SQL')

  // Ghi chú: số liệu thật + hướng mở rộng (chưa làm)
  s.text(AREA.x, 8.45, AREA.w, 0.75,
    `${BACKEND.modules} phân hệ · ${BACKEND.endpoints} endpoint REST · polling 3 giây cho IoT · AI, NFC, IoT và thanh toán vẫn là mô phỏng`,
    { size: 13, bold: true, color: C.ink, anchor: 'ctr' })
  s.text(AREA.x, 9.25, AREA.w, 0.75,
    'Hướng mở rộng (chưa làm): gateway MQTT cho thiết bị thật · WebSocket thay polling · Redis cache · AI thật qua adapter',
    { size: 12, color: C.muted, anchor: 'ctr' })

  // Chip công nghệ
  const cy = 10.4
  const cgap = 0.25
  const cw = (AREA.w - cgap * (TECH_STACK.length - 1)) / TECH_STACK.length
  TECH_STACK.forEach((t, i) => s.shape(AREA.x + i * (cw + cgap), cy, cw, AREA.bottom - cy, {
    geom: 'roundRect', radius: 12000, fill: C.white, line: C.indigo100, align: 'ctr', anchor: 'ctr', inset: 0.1,
    text: [{ text: t.short, size: 11, color: C.muted }, { text: t.chip, size: 12, bold: true, color: C.ink }],
  }))
}

export function demo(s, { dirs }) {
  s.title()
  const rowH = (AREA.bottom - AREA.y) / DEMO.shortSteps.length
  DEMO.shortSteps.forEach((step, i) => {
    const y = AREA.y + i * rowH
    s.shape(AREA.x, y + (rowH - 1.1) / 2, 1.1, 1.1, { geom: 'ellipse', fill: C.indigo, text: String(i + 1), size: 16, bold: true, color: C.white, align: 'ctr', anchor: 'ctr', inset: 0 })
    s.text(AREA.x + 1.5, y, 13.0, rowH, step, { size: 18, color: C.ink, anchor: 'ctr' })
  })
  const x = 15.9
  const w = AREA.x + AREA.w - x
  const shots = [['07-checkin-ok.png', 'Bước 3 · Check-in hợp lệ'], ['09-iot-map.png', 'Bước 4 · Bản đồ IoT']]
  const h = (AREA.bottom - AREA.y - 0.4) / 2
  shots.forEach(([file, caption], i) => {
    const r = s.picture(path.join(dirs.screenshots, file), x, AREA.y + i * (h + 0.4), w, h, { line: C.slate300 })
    s.shape(r.x + 0.2, r.y + r.h - 0.9, 5.8, 0.7, { geom: 'roundRect', radius: 50000, fill: C.indigoDark, text: caption, size: 12, bold: true, color: C.white, align: 'ctr', anchor: 'ctr', inset: 0.05 })
  })
}

const LEVEL_STYLE = { Cao: { fill: C.red50, color: C.red }, 'Trung bình': { fill: C.amber50, color: C.amber }, Thấp: { fill: C.green50, color: C.green } }

export function risks(s) {
  s.title()
  const top = topRisks(5)
  const header = ['Mã', 'Rủi ro', 'Điểm', 'Ứng phó'].map((text, i) => ({ text, align: i === 2 ? 'ctr' : 'l' }))
  const rows = top.map((r) => {
    const score = r.prob * r.impact
    const level = riskLevel(score)
    return [
      { text: r.id, bold: true, color: C.indigo, size: 14 },
      { text: r.short, bold: true, color: C.ink },
      { text: `${score} · ${level}`, align: 'ctr', bold: true, ...LEVEL_STYLE[level] },
      { text: r.responseShort, color: C.text },
    ]
  })
  s.table(AREA.x, AREA.y + 0.1, AREA.w, 0, [header, ...rows], {
    size: 15, headerFill: C.indigoDark, headerColor: C.white, colWidths: [1.6, 7.6, 3.8, 10.6], rowHeights: [0.9, ...top.map(() => 1.7)],
  })
  const y = AREA.y + 0.1 + 0.9 + 1.7 * top.length + 0.35
  s.text(AREA.x, y, AREA.w, AREA.bottom - y, `Trích từ sổ đăng ký ${RISKS.length} rủi ro (truyền thống, riêng dự án, bất khả kháng). Điểm = xác suất × ảnh hưởng (thang 1–5); mức Cao từ 15 điểm.`, { size: 14, color: C.muted, anchor: 'ctr' })
}
