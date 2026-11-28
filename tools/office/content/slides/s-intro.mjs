// Slide 1–3: trang bìa, thành viên (thẻ tên + vai trò), phân công (biểu đồ số hạng mục WBS thực hiện / review theo người).
import path from 'node:path'
import { PROJECT, MEMBERS, MODULES, ROLES, WBS, DEMO } from '../project.mjs'
import { setTitle, getTitle, emu } from '../../lib/pptx.mjs'
import { esc } from '../../lib/docx.mjs'
import { C, AREA, SLIDE } from './kit.mjs'

/** Đặt text + vị trí cho placeholder subTitle của trang bìa. */
function setSubtitle(xml, text, { x, y, w, h }) {
  return xml.replace(/<p:sp>(?:(?!<\/p:sp>)[\s\S])*?<p:ph type="subTitle"[\s\S]*?<\/p:sp>/, (sp) =>
    sp
      .replace(/<a:off x="\d+" y="\d+"\/><a:ext cx="\d+" cy="\d+"\/>/, `<a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/>`)
      .replace(/<a:bodyPr[^>]*?(?:\/>|>[\s\S]*?<\/a:bodyPr>)/, '<a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:normAutofit/></a:bodyPr>')
      .replace(/<a:p>[\s\S]*<\/a:p>/, `<a:p><a:pPr marL="0" indent="0" algn="l"><a:buNone/></a:pPr><a:r><a:rPr lang="vi-VN" sz="2000" b="1" dirty="0"><a:solidFill><a:srgbClr val="${C.indigoDark}"/></a:solidFill></a:rPr><a:t>${esc(text)}</a:t></a:r></a:p>`),
  )
}

export function cover(s, { dirs }) {
  s.shape(0, 0, SLIDE.w, 0.35, { fill: C.indigo })
  s.xml = setTitle(s.xml, getTitle(s.xml), { box: { x: emu(1.2), y: emu(1.2), cx: emu(12.6), cy: emu(0.9) }, size: 16, bold: true, color: C.indigo, spc: 300, anchor: 'ctr' })
  s.text(1.2, 2.15, 12.6, 0.8, `Môn ${PROJECT.course}`, { size: 16, color: C.muted })
  s.text(1.2, 3.1, 12.6, 3.9, PROJECT.name, { size: 30, bold: true, color: C.ink })
  s.xml = setSubtitle(s.xml, `${PROJECT.team} · Báo cáo tại ${PROJECT.reportDate}`, { x: 1.2, y: 7.25, w: 12.6, h: 0.95 })
  s.text(1.2, 8.55, 13.0, 3.3, [
    `Khách hàng: ${PROJECT.client}`,
    `Sự kiện demo: ${DEMO.eventName}`,
    `Thời gian: ${PROJECT.start} – ${PROJECT.end} (${PROJECT.durationWeeks} tuần)`,
  ].map((text) => ({ text })), { size: 14, color: C.text })
  const r = s.picture(path.join(dirs.screenshots, '02-dashboard-organizer.png'), 14.4, 2.3, 10.1, 8.6, { line: C.slate300 })
  s.text(r.x, r.y + r.h + 0.15, r.w, 0.6, 'Prototype: trang Tổng quan của Ban tổ chức', { size: 12, color: C.muted, align: 'ctr' })
  s.shape(0, 12.65, SLIDE.w, SLIDE.h - 12.65, {
    fill: C.indigoDark, anchor: 'ctr', align: 'ctr', size: 18, bold: true, color: C.white,
    text: `${MEMBERS.length} thành viên · ${MODULES.length} phân hệ · ${ROLES.length} vai trò · ${PROJECT.durationWeeks} tuần`,
  })
}

const initials = (m) => m.short.split(' ').map((w) => w[0]).join('').toUpperCase()

export function members(s) {
  s.title()
  const cols = 3
  const gap = 0.5
  const w = (AREA.w - gap * (cols - 1)) / cols
  const h = (AREA.bottom - AREA.y - gap) / 2
  MEMBERS.forEach((m, i) => {
    const x = AREA.x + (i % cols) * (w + gap)
    const y = AREA.y + Math.floor(i / cols) * (h + gap)
    s.shape(x, y, w, h, { geom: 'roundRect', radius: 6000, fill: C.bg, line: C.line })
    s.shape(x + (w - 2.0) / 2, y + 0.5, 2.0, 2.0, { geom: 'ellipse', fill: i === 0 ? C.indigoDark : C.indigo, text: initials(m), size: 20, bold: true, color: C.white, align: 'ctr', anchor: 'ctr', inset: 0 })
    s.text(x + 0.3, y + 2.75, w - 0.6, 0.9, m.name, { size: 18, bold: true, color: C.ink, align: 'ctr', anchor: 'ctr' })
    s.shape(x + 0.4, y + 3.8, w - 0.8, 1.25, { geom: 'roundRect', radius: 30000, fill: C.indigo50, text: m.role, size: 14, bold: true, color: C.indigo, align: 'ctr', anchor: 'ctr', inset: 0.1 })
  })
}

export function assignments(s) {
  s.title()
  const owned = (m) => WBS.filter((r) => r.owner === m.name).length
  const reviewed = (m) => WBS.filter((r) => r.reviewer === m.name).length
  const max = Math.max(...MEMBERS.flatMap((m) => [owned(m), reviewed(m)]))
  // Chú giải
  s.shape(7.9, AREA.y + 0.15, 0.5, 0.4, { fill: C.indigo })
  s.text(8.55, AREA.y, 4.5, 0.7, 'Hạng mục thực hiện', { size: 14, color: C.text, anchor: 'ctr' })
  s.shape(13.4, AREA.y + 0.15, 0.5, 0.4, { fill: C.indigo100, line: C.indigo })
  s.text(14.05, AREA.y, 4.0, 0.7, 'Hạng mục review', { size: 14, color: C.text, anchor: 'ctr' })

  const top = AREA.y + 0.95
  const rowH = (AREA.bottom - top) / MEMBERS.length
  const barX = 7.9
  const barW = 8.2
  MEMBERS.forEach((m, i) => {
    const y = top + i * rowH
    s.text(AREA.x, y + 0.05, 6.8, 0.8, m.short, { size: 18, bold: true, color: C.ink })
    s.text(AREA.x, y + 0.8, 6.8, 0.6, m.role, { size: 12, color: C.muted })
    const wo = (barW * owned(m)) / max
    const wr = (barW * reviewed(m)) / max
    s.shape(barX, y + 0.2, wo, 0.55, { fill: C.indigo })
    s.text(barX + wo + 0.15, y + 0.1, 1.2, 0.75, String(owned(m)), { size: 14, bold: true, color: C.indigo, anchor: 'ctr' })
    s.shape(barX, y + 0.85, wr, 0.4, { fill: C.indigo100, line: C.indigo })
    s.text(barX + wr + 0.15, y + 0.75, 1.2, 0.6, String(reviewed(m)), { size: 12, color: C.muted, anchor: 'ctr' })
  })

  const px = 18.1
  const pw = AREA.x + AREA.w - px
  s.shape(px, AREA.y, pw, AREA.bottom - AREA.y, { geom: 'roundRect', radius: 5000, fill: C.indigo50 })
  s.text(px + 0.5, AREA.y + 0.6, pw - 1.0, 1.8, String(WBS.length), { size: 48, bold: true, color: C.indigo })
  s.text(px + 0.5, AREA.y + 2.4, pw - 1.0, 0.9, 'hạng mục WBS', { size: 18, bold: true, color: C.ink })
  s.text(px + 0.5, AREA.y + 3.5, pw - 1.0, 2.4, 'Mỗi hạng mục có một người thực hiện và một người review khác nhau', { size: 15, color: C.text })
  s.line(px + 0.5, AREA.y + 6.3, px + pw - 0.5, AREA.y + 6.3, { color: C.slate300, width: 9525 })
  s.text(px + 0.5, AREA.y + 6.7, pw - 1.0, 3.6, `Phân công chi tiết: bảng WBS trong file Excel đi kèm`, { size: 15, color: C.text })
}
