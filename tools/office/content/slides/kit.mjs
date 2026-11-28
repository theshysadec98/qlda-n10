// Bộ công cụ dựng slide: bảng màu (indigo/slate như prototype), lưới bố cục (cm) và lớp Slide bọc các helper của lib/pptx.mjs.
import fs from 'node:fs'
import { emu, getSlide, setSlide, setTitle, getTitle, addShape, addLine, addTable, addPicture } from '../../lib/pptx.mjs'

/** Bảng màu (hex) khớp Tailwind indigo/slate của prototype. */
export const C = {
  indigo: '4F46E5', indigoDark: '312E81', indigo100: 'E0E7FF', indigo50: 'EEF2FF',
  ink: '0F172A', text: '334155', muted: '64748B', line: 'E2E8F0', bg: 'F8FAFC', slate300: 'CBD5E1', white: 'FFFFFF',
  green: '059669', green50: 'D1FAE5', amber: 'B45309', amber50: 'FEF3C7', red: 'DC2626', red50: 'FEE2E2',
}

/** Kích thước slide 16:9 của template (cm) và vùng nội dung dưới tiêu đề. */
export const SLIDE = { w: 25.4, h: 14.2875 }
export const AREA = { x: 0.9, y: 2.35, w: 23.6, bottom: 13.65 }

/** Kích thước PNG (px) đọc từ header IHDR. */
export function pngSize(file) {
  const b = fs.readFileSync(file)
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
}

const box = (x, y, w, h) => ({ x: emu(x), y: emu(y), cx: emu(w), cy: emu(h) })

/** Một slide đang dựng; mọi toạ độ tính bằng cm. Gọi done() để ghi lại vào zip. */
export class Slide {
  constructor(zip, pos) {
    this.zip = zip
    this.pos = pos
    this.xml = getSlide(zip, pos)
  }

  /** Tiêu đề slide nội dung: đặt lên đầu trang, căn trái, kèm vạch nhấn và đường kẻ mảnh. Mặc định giữ text của template. */
  title(text = getTitle(this.xml)) {
    this.xml = setTitle(this.xml, text, { box: box(1.35, 0.5, 23.15, 1.3), size: 24, bold: true, color: C.ink, anchor: 'ctr' })
    this.shape(AREA.x, 0.65, 0.18, 1.0, { fill: C.indigo })
    this.line(AREA.x, 2.0, AREA.x + AREA.w, 2.0, { color: C.line, width: 9525 })
    return this
  }

  /** Hình có chữ. opts như addShape (geom, fill, line, text, size, bold, color, align, anchor, inset tính bằng cm). */
  shape(x, y, w, h, opts = {}) {
    this.xml = addShape(this.xml, box(x, y, w, h), { ...opts, inset: emu(opts.inset ?? 0.2) })
    return this
  }

  /** Khối chữ không nền, không lề trong. */
  text(x, y, w, h, text, opts = {}) {
    return this.shape(x, y, w, h, { inset: 0, ...opts, text })
  }

  line(x1, y1, x2, y2, opts = {}) {
    this.xml = addLine(this.xml, { x: emu(x1), y: emu(y1) }, { x: emu(x2), y: emu(y2) }, opts)
    return this
  }

  /** Bảng; opts.colWidths / opts.rowHeights tính bằng cm. */
  table(x, y, w, h, rows, opts = {}) {
    const o = { ...opts }
    if (o.colWidths) o.colWidths = o.colWidths.map(emu)
    if (o.rowHeights) o.rowHeights = o.rowHeights.map(emu)
    const height = o.rowHeights ? opts.rowHeights.reduce((s, v) => s + v, 0) : h
    this.xml = addTable(this.xml, box(x, y, w, height), rows, o)
    return this
  }

  /** Ảnh PNG đặt vừa khung w × h (giữ tỉ lệ, căn giữa trong khung); trả về khung thực tế {x, y, w, h}. */
  picture(file, x, y, w, h, opts = {}) {
    const { w: pw, h: ph } = pngSize(file)
    const scale = Math.min(w / pw, h / ph)
    const r = { w: pw * scale, h: ph * scale }
    r.x = x + (w - r.w) / 2
    r.y = y + (h - r.h) / 2
    setSlide(this.zip, this.pos, this.xml)
    addPicture(this.zip, this.pos, file, box(r.x, r.y, r.w, r.h), opts)
    this.xml = getSlide(this.zip, this.pos)
    return r
  }

  done() {
    setSlide(this.zip, this.pos, this.xml)
  }
}

/** Số tiền theo triệu đồng, một chữ số thập phân kiểu Việt Nam ("525,0 tr"). */
export const millions = (n) => `${(n / 1e6).toFixed(1).replace('.', ',')} tr`

/** Số thập phân kiểu Việt Nam với `d` chữ số sau dấu phẩy. */
export const dec = (n, d = 2) => n.toFixed(d).replace('.', ',')
