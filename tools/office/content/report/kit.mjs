// Bộ dựng XML cho báo cáo: đoạn văn, heading có bookmark (cho mục lục), bảng có chú thích "Bảng n.",
// hình có chú thích "Hình n.", ngắt section dọc/ngang. Mỗi lần build tạo một ctx mới (đánh số lại từ đầu).
import path from 'node:path'
import { esc, addImage, pngSize } from '../../lib/docx.mjs'
import { HEADING } from '../../lib/styles.mjs'

const CM = 360000 // EMU mỗi cm
const TWIP_CM = 567 // twip mỗi cm
export const PORTRAIT = { w: 11906, h: 16838, top: 1134, right: 1134, bottom: 1134, left: 1701 }
export const LANDSCAPE = { w: 16838, h: 11906, top: 1134, right: 1134, bottom: 1134, left: 1134 }
/** Bề rộng vùng chữ (cm). */
export const textWidthCm = (pg) => (pg.w - pg.left - pg.right) / TWIP_CM

/** "**đậm**" trong chuỗi → run đậm. */
export function runs(text, base = {}) {
  return String(text)
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) => {
      const bold = part.startsWith('**') && part.endsWith('**')
      return run(bold ? part.slice(2, -2) : part, { ...base, bold: base.bold || bold })
    })
    .join('')
}

function run(text, { bold, italic, size, color } = {}) {
  const rPr = [bold && '<w:b/><w:bCs/>', italic && '<w:i/><w:iCs/>', color && `<w:color w:val="${color}"/>`, size && `<w:sz w:val="${size * 2}"/><w:szCs w:val="${size * 2}"/>`]
    .filter(Boolean)
    .join('')
  const body = String(text)
    .split('\n')
    .map((l) => `<w:t xml:space="preserve">${esc(l)}</w:t>`)
    .join('<w:br/>')
  return `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ''}${body}</w:r>`
}

/** pPr dùng chung. opts: align, before, after, line (240 = đơn), indent (twip dòng đầu), left, keepNext, keepLines, pageBreakBefore, style. */
function pPr(o = {}) {
  return (
    '<w:pPr>' +
    (o.style ? `<w:pStyle w:val="${o.style}"/>` : '') +
    (o.keepNext ? '<w:keepNext/>' : '') +
    (o.keepLines ? '<w:keepLines/>' : '') +
    (o.pageBreakBefore ? '<w:pageBreakBefore/>' : '') +
    (o.tabs ?? '') +
    `<w:spacing w:before="${o.before ?? 0}" w:after="${o.after ?? 120}" w:line="${o.line ?? 312}" w:lineRule="auto"/>` +
    (o.indent || o.left ? `<w:ind w:left="${o.left ?? 0}" w:firstLine="${o.indent ?? 0}"/>` : '') +
    `<w:jc w:val="${o.align ?? 'both'}"/>` +
    (o.sectPr ?? '') +
    '</w:pPr>'
  )
}

/** Đoạn văn thân bài: canh đều, thụt đầu dòng 1 cm, giãn dòng 1,3. */
export const para = (text, o = {}) => `<w:p>${pPr({ indent: 567, ...o })}${runs(text, o)}</w:p>`

/** Gạch đầu dòng (ký tự "–" + thụt treo, không phụ thuộc numbering của template). */
export const bullets = (items, o = {}) =>
  items
    .map((t) => `<w:p>${pPr({ left: 567, indent: -283, after: 60, ...o }).replace('w:firstLine="-283"', 'w:hanging="283"')}${run('– ')}${runs(t, o)}</w:p>`)
    .join('')

/** Bảng: rows[0] là tiêu đề. Ô: chuỗi hoặc {text, bold, align, shade, span}. widths tính bằng cm. */
/**
 * keep: giữ cả bảng trên một trang (mặc định cho bảng ≤ 12 hàng); bảng dài vẫn giữ 3 hàng cuối (hàng tổng) đi cùng nhau.
 * keepWithNext: giữ hàng cuối với đoạn văn ngay sau bảng.
 */
export function grid(rows, { widths, size = 11, align = [], header = true, shadeRows = {}, keep = rows.length <= 12, keepWithNext = false } = {}) {
  const stick = (ri) => (keep ? ri < rows.length - 1 : ri >= rows.length - 3 && ri < rows.length - 1) || (keepWithNext && ri === rows.length - 1)
  const tw = widths.map((w) => Math.round(w * TWIP_CM))
  const border = (t) => `<w:${t} w:val="single" w:sz="4" w:space="0" w:color="7F7F7F"/>`
  const tblPr =
    `<w:tblPr><w:tblW w:w="${tw.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:jc w:val="center"/>` +
    `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders>` +
    '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>'
  const trs = rows.map((row, ri) => {
    const head = header && ri === 0
    let ci = 0
    const cells = row.map((raw) => {
      const c = raw !== null && typeof raw === 'object' ? raw : { text: raw ?? '' }
      const span = c.span ?? 1
      const w = tw.slice(ci, ci + span).reduce((a, b) => a + b, 0)
      const al = c.align ?? (head ? 'center' : align[ci] ?? 'left')
      ci += span
      const shade = c.shade ?? (head ? 'D9E2F3' : shadeRows[ri])
      const tcPr = `<w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ''}<w:vAlign w:val="center"/></w:tcPr>`
      const lines = String(c.text ?? '').split('\n')
      const ps = lines.map((l) => `<w:p>${pPr({ align: al, after: 0, line: 252, keepNext: stick(ri) })}${runs(l, { size, bold: c.bold ?? head, italic: c.italic })}</w:p>`)
      return `<w:tc>${tcPr}${ps.join('')}</w:tc>`
    })
    return `<w:tr><w:trPr><w:cantSplit/>${head ? '<w:tblHeader/>' : ''}</w:trPr>${cells.join('')}</w:tr>`
  })
  return `<w:tbl>${tblPr}<w:tblGrid>${tw.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${trs.join('')}</w:tbl>`
}

/** sectPr của một section (footer dùng lại của template, đánh số trang liên tục). */
export function sectPr(pg, footerRel, { cover = false } = {}) {
  const orient = pg.w > pg.h ? ' w:orient="landscape"' : ''
  return (
    `<w:sectPr><w:footerReference w:type="default" r:id="${footerRel}"/><w:pgSz w:w="${pg.w}" w:h="${pg.h}"${orient}/>` +
    `<w:pgMar w:top="${pg.top}" w:right="${pg.right}" w:bottom="${pg.bottom}" w:left="${pg.left}" w:header="720" w:footer="567" w:gutter="0"/>` +
    (cover ? `<w:pgBorders w:offsetFrom="page">${['top', 'left', 'bottom', 'right'].map((s) => `<w:${s} w:val="double" w:sz="6" w:space="24" w:color="1F3864"/>`).join('')}</w:pgBorders>` : '') +
    `<w:cols w:space="720"/>${cover ? '<w:titlePg/>' : ''}</w:sectPr>`
  )
}

/**
 * Tạo ctx cho một lần build. zip: docx đang dựng (để thêm ảnh); dirs: {diagrams, screenshots}; footerRel: rId footer.
 * ctx.headings ghi lại mọi heading (cấp, text, bookmark) để dựng mục lục.
 */
export function createCtx({ zip, dirs, footerRel }) {
  const figNo = new Map()
  let tab = 0
  let bm = 0
  let drawing = 0
  let current = PORTRAIT
  const headings = []
  const ctx = {
    headings,
    para,
    bullets,
    /** Số của hình theo khoá: hình được đánh số theo thứ tự được nhắc đến (hoặc xuất hiện) lần đầu. */
    ref(key) {
      if (!figNo.has(key)) figNo.set(key, figNo.size + 1)
      return figNo.get(key)
    },
    /** Số bảng kế tiếp (để dẫn chiếu trong đoạn văn đứng ngay trước bảng). */
    nt: (k = 1) => tab + k,
    heading(text, level, o = {}) {
      const name = `_Toc${String(++bm).padStart(4, '0')}`
      headings.push({ level, text, name })
      const opts = { style: HEADING[level], keepNext: true, keepLines: true, align: 'left', after: 120, line: 276, before: level === 1 ? 0 : 240, ...o }
      return `<w:p>${pPr(opts)}<w:bookmarkStart w:id="${bm}" w:name="${name}"/>${runs(text)}<w:bookmarkEnd w:id="${bm}"/></w:p>`
    },
    h1: (text) => ctx.heading(text, 1, { pageBreakBefore: true }),
    h2: (text) => ctx.heading(text, 2),
    h3: (text) => ctx.heading(text, 3),
    /** Bảng kèm chú thích "Bảng n. …" phía trên. */
    table(caption, rows, o = {}) {
      tab += 1
      const cap = `<w:p>${pPr({ align: 'center', before: 120, after: 80, line: 252, keepNext: true })}${run(`Bảng ${tab}. `, { bold: true, size: 12 })}${run(caption, { italic: true, size: 12 })}</w:p>`
      // đoạn đệm sau bảng: cao cố định 6 pt để không tự tạo một trang trắng khi bảng vừa chạm đáy trang
      const spacer = `<w:p><w:pPr>${o.keepWithNext ? '<w:keepNext/>' : ''}<w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/><w:rPr><w:sz w:val="4"/><w:szCs w:val="4"/></w:rPr></w:pPr></w:p>`
      return cap + grid(rows, o) + spacer
    },
    /** Ảnh PNG co vừa widthCm × maxHeightCm (không phóng to quá cỡ tự nhiên ở 96 dpi × 2). */
    picture(file, widthCm, maxHeightCm) {
      const { width, height } = pngSize(file)
      let w = widthCm
      let h = (w * height) / width
      if (h > maxHeightCm) {
        h = maxHeightCm
        w = (h * width) / height
      }
      const rel = addImage(zip, file)
      const id = ++drawing
      const name = path.basename(file)
      const A = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"'
      const PIC = 'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'
      const ext = `cx="${Math.round(w * CM)}" cy="${Math.round(h * CM)}"`
      return (
        `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent ${ext}/><wp:docPr id="${id}" name="${esc(name)}"/>` +
        `<wp:cNvGraphicFramePr><a:graphicFrameLocks ${A} noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
        `<a:graphic ${A}><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic ${PIC}>` +
        `<pic:nvPicPr><pic:cNvPr id="${id}" name="${esc(name)}"/><pic:cNvPicPr/></pic:nvPicPr>` +
        `<pic:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
        `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${ext}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
        '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'
      )
    },
    /** Hình (1 hoặc nhiều ảnh cạnh nhau) + chú thích "Hình n. …" căn giữa phía dưới. */
    figure(files, caption, { width = 16, maxHeight = 22, key = caption } = {}) {
      const fig = ctx.ref(key)
      const list = Array.isArray(files) ? files : [files]
      const pics = list.map((f) => ctx.picture(f, width, maxHeight)).join(run('   '))
      return (
        `<w:p>${pPr({ align: 'center', before: 120, after: 60, line: 240, keepNext: true })}${pics}</w:p>` +
        `<w:p>${pPr({ align: 'center', after: 200, line: 252 })}${run(`Hình ${fig}. `, { bold: true, size: 12 })}${run(caption, { italic: true, size: 12 })}</w:p>`
      )
    },
    /** Chỗ để nhóm tự chèn ảnh (ảnh họp): khung trống ghi "[chèn ảnh]" + chú thích. */
    figurePlaceholder(caption) {
      const fig = ctx.ref(caption)
      const box = grid([[{ text: '[chèn ảnh]', align: 'center', italic: true }]], { widths: [12], header: false, size: 12 })
      return (
        box.replace('<w:tr><w:trPr>', '<w:tr><w:trPr><w:trHeight w:val="2268"/>') +
        `<w:p>${pPr({ align: 'center', before: 60, after: 200, line: 252 })}${run(`Hình ${fig}. `, { bold: true, size: 12 })}${run(caption, { italic: true, size: 12 })}</w:p>`
      )
    },
    diagram: (name) => path.join(dirs.diagrams, `${name}.png`),
    shot: (name) => path.join(dirs.screenshots, `${name}.png`),
    /** Kết thúc section hiện tại và chuyển sang khổ ngang / dọc. */
    switchTo(pg) {
      const end = `<w:p>${pPr({ after: 0, line: 240, sectPr: sectPr(current, footerRel) })}</w:p>`
      current = pg
      return end
    },
    landscape: () => ctx.switchTo(LANDSCAPE),
    portrait: () => ctx.switchTo(PORTRAIT),
    /** sectPr cuối thân văn bản (section đang mở). */
    finalSectPr: () => sectPr(current, footerRel),
    /** Kết thúc section trang bìa (viền trang, không hiện số trang). */
    endCover: () => `<w:p>${pPr({ after: 0, line: 240, sectPr: sectPr(PORTRAIT, footerRel, { cover: true }) })}</w:p>`,
    landscapeWidth: textWidthCm(LANDSCAPE),
    counts: () => ({ figures: figNo.size, tables: tab }),
  }
  return ctx
}
