// Helper tối giản để thay thân văn bản Word mà vẫn giữ styles, numbering, header/footer và sectPr của template.
import fs from 'node:fs'
import path from 'node:path'
import PizZip from 'pizzip'
import { HEADING } from './styles.mjs'

const DOC = 'word/document.xml'
const RELS = 'word/_rels/document.xml.rels'
const CT = '[Content_Types].xml'
const IMAGE_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image'

/** Escape text cho XML (mọi text đưa vào docx đều phải đi qua hàm này). */
export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

/** Mở file docx. */
export function loadDocx(filePath) {
  const zip = new PizZip(fs.readFileSync(filePath))
  return { zip, xml: zip.file(DOC).asText() }
}

/** Danh sách style trong word/styles.xml: {id, name, type}. */
export function listStyles(zip) {
  const xml = zip.file('word/styles.xml').asText()
  return [...xml.matchAll(/<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g)].map((m) => ({
    id: /w:styleId="([^"]+)"/.exec(m[1])?.[1],
    name: /<w:name w:val="([^"]+)"/.exec(m[2])?.[1] ?? null,
    type: /w:type="([^"]+)"/.exec(m[1])?.[1],
  }))
}

/** Một run; text có "\n" → ngắt dòng, "\t" → tab. */
function run({ text, bold, italic, size, color }) {
  const rPr = [bold && '<w:b/>', italic && '<w:i/>', color && `<w:color w:val="${color}"/>`, size && `<w:sz w:val="${size * 2}"/><w:szCs w:val="${size * 2}"/>`]
    .filter(Boolean)
    .join('')
  const body = String(text ?? '')
    .split('\n')
    .map((line) => line.split('\t').map((t) => `<w:t xml:space="preserve">${esc(t)}</w:t>`).join('<w:tab/>'))
    .join('<w:br/>')
  return `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ''}${body}</w:r>`
}

/**
 * Đoạn văn. `content` là chuỗi hoặc mảng run [{text, bold?, italic?}].
 * opts: style, bold, italic, size (pt), color, align (left|center|right|both), numId + ilvl (danh sách), spacingAfter (twip), keepNext.
 */
export function p(content, opts = {}) {
  const { style, align, numId, ilvl = 0, spacingAfter, keepNext } = opts
  const pPr = [
    style && `<w:pStyle w:val="${style}"/>`,
    keepNext && '<w:keepNext/>',
    numId != null && `<w:numPr><w:ilvl w:val="${ilvl}"/><w:numId w:val="${numId}"/></w:numPr>`,
    spacingAfter != null && `<w:spacing w:after="${spacingAfter}"/>`,
    align && `<w:jc w:val="${align}"/>`,
  ]
    .filter(Boolean)
    .join('')
  const runs = (Array.isArray(content) ? content : [{ text: content }]).map((r) =>
    run({ bold: opts.bold, italic: opts.italic, size: opts.size, color: opts.color, ...r }),
  )
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runs.join('')}</w:p>`
}

/** Heading cấp 1–6 theo style ID thật của template (Heading1…Heading6). */
export function heading(text, level = 1, opts = {}) {
  const style = HEADING[level]
  if (!style) throw new Error(`Heading level phải từ 1 đến 6, nhận ${level}`)
  return p(text, { ...opts, style })
}

/** Ngắt trang. */
export const pageBreak = () => '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'

const BORDER = (tag) => `<w:${tag} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`

/**
 * Bảng. rows: mảng hàng; mỗi ô là chuỗi/số/null hoặc {text, bold, align, shade}.
 * opts: header (mặc định true: hàng đầu in đậm, tô nền, lặp lại khi sang trang), style (table style ID),
 * widths (twip mỗi cột; mặc định chia đều 9000), size (pt), headerShade (hex).
 */
export function table(rows, opts = {}) {
  const { header = true, style, size, headerShade = 'D9E2F3' } = opts
  const cols = Math.max(...rows.map((r) => r.length))
  const widths = opts.widths ?? Array.from({ length: cols }, () => Math.floor(9000 / cols))
  const tblPr =
    `<w:tblPr>${style ? `<w:tblStyle w:val="${style}"/>` : ''}<w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/>` +
    `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(BORDER).join('')}</w:tblBorders>` +
    '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>'
  const grid = `<w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`
  const trs = rows.map((row, ri) => {
    const isHead = header && ri === 0
    const cells = Array.from({ length: cols }, (_, ci) => {
      const raw = row[ci]
      const cell = raw !== null && typeof raw === 'object' ? raw : { text: raw ?? '' }
      const shade = cell.shade ?? (isHead ? headerShade : null)
      const tcPr = `<w:tcPr><w:tcW w:w="${widths[ci]}" w:type="dxa"/>${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ''}</w:tcPr>`
      return `<w:tc>${tcPr}${p(String(cell.text ?? ''), { bold: cell.bold ?? isHead, align: cell.align ?? (isHead ? 'center' : undefined), size, spacingAfter: 0 })}</w:tc>`
    })
    return `<w:tr>${isHead ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${cells.join('')}</w:tr>`
  })
  return `<w:tbl>${tblPr}${grid}${trs.join('')}</w:tbl>`
}

let docPrId = 1000

/** Đoạn chứa ảnh inline. relId lấy từ addImage; cx, cy tính bằng EMU (1 cm = 360000). */
export function image(relId, cx, cy, { name = 'Hình', align = 'center' } = {}) {
  const id = ++docPrId
  const A = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"'
  const PIC = 'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'
  const ext = `cx="${Math.round(cx)}" cy="${Math.round(cy)}"`
  return (
    `<w:p><w:pPr><w:jc w:val="${align}"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">` +
    `<wp:extent ${ext}/><wp:docPr id="${id}" name="${esc(name)} ${id}"/>` +
    `<wp:cNvGraphicFramePr><a:graphicFrameLocks ${A} noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
    `<a:graphic ${A}><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic ${PIC}>` +
    `<pic:nvPicPr><pic:cNvPr id="${id}" name="${esc(name)}"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${ext}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
  )
}

/** Kích thước PNG (px) đọc từ chunk IHDR. */
export function pngSize(pngPath) {
  const b = fs.readFileSync(pngPath)
  if (b.toString('ascii', 12, 16) !== 'IHDR') throw new Error(`Không phải PNG: ${pngPath}`)
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
}

/** Thêm PNG vào word/media + relationship + Default png trong [Content_Types]. Trả về rId mới. */
export function addImage(zip, pngPath) {
  const used = Object.keys(zip.files).map((n) => /^word\/media\/image(\d+)\./.exec(n)?.[1]).filter(Boolean).map(Number)
  const media = `media/image${Math.max(0, ...used) + 1}.png`
  zip.file(`word/${media}`, fs.readFileSync(pngPath))

  const rels = zip.file(RELS).asText()
  const ids = [...rels.matchAll(/Id="rId(\d+)"/g)].map((m) => Number(m[1]))
  const relId = `rId${Math.max(0, ...ids) + 1}`
  zip.file(RELS, rels.replace('</Relationships>', `<Relationship Id="${relId}" Type="${IMAGE_REL}" Target="${media}"/></Relationships>`))

  const ct = zip.file(CT).asText()
  if (!/Extension="png"/i.test(ct)) zip.file(CT, ct.replace(/(<Types[^>]*>)/,'$1<Default Extension="png" ContentType="image/png"/>'))
  return relId
}

/** Thay toàn bộ thân văn bản bằng xmlBody, giữ lại w:sectPr cuối (khổ giấy, lề, footer/header). */
export function replaceBody(zip, xmlBody) {
  const doc = zip.file(DOC).asText()
  const start = doc.indexOf('<w:body>')
  const end = doc.lastIndexOf('</w:body>')
  if (start < 0 || end < 0) throw new Error('document.xml không có <w:body>')
  const inner = doc.slice(start + '<w:body>'.length, end)
  const sectStart = inner.lastIndexOf('<w:sectPr')
  const sect = sectStart >= 0 && /<\/w:sectPr>\s*$/.test(inner) ? inner.slice(sectStart) : ''
  zip.file(DOC, `${doc.slice(0, start)}<w:body>${xmlBody}${sect}${doc.slice(end)}`)
}

/** Ghi zip ra file (tạo thư mục nếu cần). */
export function save(zip, outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }))
}
