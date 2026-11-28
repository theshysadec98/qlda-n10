// Slide 11–12: kết quả tại ngày báo cáo (số liệu frontend + backend + 3 ảnh) và danh mục sản phẩm nộp.
import path from 'node:path'
import { PROJECT, WBS, MODULES, PROTOTYPE, BACKEND } from '../project.mjs'
import { TARGETS, ROOT } from '../../lib/paths.mjs'
import { DONE_ROWS, EARLY_ROWS, IN_PROGRESS_ROWS, PLANNED_PHASES } from '../report/data.mjs'
import { C, AREA } from './kit.mjs'

/** Số hạng mục WBS đã hoàn thành tại ngày báo cáo (kể cả hạng mục giai đoạn 6 làm sớm). */
export const doneWbs = () => DONE_ROWS.length

export function results(s, { dirs }) {
  s.title()
  const tiles = [
    [`${doneWbs()}/${WBS.length}`, `hạng mục xong, ${IN_PROGRESS_ROWS.length} đang làm sớm`],
    [`${MODULES.length} + 1`, 'phân hệ, kể cả Quản trị'],
    [`${BACKEND.endpoints}`, 'endpoint REST (Spring Boot)'],
    [`${BACKEND.unitTestsAtLeast + BACKEND.itTestsAtLeast}+`, 'test backend đều đạt'],
    [`${PROTOTYPE.testsAtLeast}+`, 'test frontend đều đạt'],
  ]
  const gap = 0.4
  const tw = (AREA.w - gap * (tiles.length - 1)) / tiles.length
  tiles.forEach(([big, label], i) => {
    const x = AREA.x + i * (tw + gap)
    s.shape(x, AREA.y, tw, 2.6, { geom: 'roundRect', radius: 8000, fill: C.indigo50, line: C.indigo100 })
    s.text(x, AREA.y + 0.2, tw, 1.35, big, { size: 28, bold: true, color: C.indigo, align: 'ctr', anchor: 'ctr' })
    s.text(x + 0.15, AREA.y + 1.55, tw - 0.3, 0.9, label, { size: 13, color: C.text, align: 'ctr', anchor: 'ctr' })
  })

  const shots = [['03-events-kanban.png', 'Kế hoạch sự kiện (Kanban)'], ['10-budget.png', 'Ngân sách theo hạng mục'], ['13-feedback-ai.png', 'Đánh giá và AI tóm tắt']]
  const sw = (AREA.w - gap * 2) / 3
  const sy = AREA.y + 3.0
  shots.forEach(([file, caption], i) => {
    const r = s.picture(path.join(dirs.screenshots, file), AREA.x + i * (sw + gap), sy, sw, 4.75, { line: C.slate300 })
    s.text(r.x, r.y + r.h + 0.1, r.w, 0.65, caption, { size: 13, color: C.muted, align: 'ctr', anchor: 'ctr' })
  })

  const ny = sy + 4.75 + 0.95
  const next = PLANNED_PHASES[0]
  s.shape(AREA.x, ny, AREA.w, AREA.bottom - ny, {
    geom: 'roundRect', radius: 10000, fill: C.bg, line: C.line, anchor: 'ctr', inset: 0.35, size: 16, color: C.ink,
    text: `Tiếp theo: thiết bị IoT/NFC và AI thật (GĐ 6), ${next.name.charAt(0).toLowerCase()}${next.name.slice(1)} từ ${next.start}; nghiệm thu và đóng dự án ${PROJECT.end}.`,
  })
}

const rel = (k) => path.relative(ROOT, TARGETS[k]).split(path.sep).join('/')

export function deliverables(s) {
  s.title()
  const items = [
    ['Báo cáo dự án', rel('report')],
    ['Slide thuyết trình', rel('slides')],
    ['Bảng phân công và WBS', rel('xlsx')],
    ['Biên bản họp lần 1', rel('minutes')],
    ['Mã nguồn frontend và backend', `${PROTOTYPE.path} · ${BACKEND.path}`],
    ['Video thử nghiệm phần mềm', 'Quay theo kịch bản demo 6 bước'],
  ]
  const gx = 0.5
  const gy = 0.35
  const w = (AREA.w - gx) / 2
  const h = (AREA.bottom - AREA.y - gy * 2) / 3
  items.forEach(([name, where], i) => {
    const x = AREA.x + (i % 2) * (w + gx)
    const y = AREA.y + Math.floor(i / 2) * (h + gy)
    s.shape(x, y, w, h, { geom: 'roundRect', radius: 8000, fill: C.bg, line: C.line })
    s.shape(x + 0.45, y + (h - 1.2) / 2, 1.2, 1.2, { geom: 'ellipse', fill: C.green, text: '✓', size: 20, bold: true, color: C.white, align: 'ctr', anchor: 'ctr', inset: 0 })
    s.text(x + 2.0, y + 0.2, w - 2.3, h - 0.4, [{ text: name, size: 18, bold: true, color: C.ink }, { text: where, size: 13, color: C.muted }], { anchor: 'ctr' })
  })
}
