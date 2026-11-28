// Helper tối giản để điền nội dung vào slide có sẵn (giữ theme/layout của template).
// Mọi hàm nhận/trả "vị trí slide" theo thứ tự trình chiếu (1-based), không phải số trong tên file.
import fs from 'node:fs'
import path from 'node:path'
import PizZip from 'pizzip'
import { esc } from './docx.mjs'
import { decodeXml } from './text.mjs'

const PRES = 'ppt/presentation.xml'
const PRES_RELS = 'ppt/_rels/presentation.xml.rels'
const CT = '[Content_Types].xml'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const SLIDE_CT = 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml'
const NOTES_CT = 'application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml'

/** cm → EMU. */
export const emu = (cm) => Math.round(cm * 360000)

export const loadPptx = (filePath) => new PizZip(fs.readFileSync(filePath))

/** Đường dẫn part của các slide theo thứ tự trình chiếu. */
function slideParts(zip) {
  const rels = zip.file(PRES_RELS).asText()
  const target = (rid) => new RegExp(`<Relationship [^>]*Id="${rid}"[^>]*>`).exec(rels)?.[0].match(/Target="([^"]+)"/)[1]
  const list = zip.file(PRES).asText().match(/<p:sldIdLst>([\s\S]*?)<\/p:sldIdLst>/)[1]
  return [...list.matchAll(/r:id="(rId\d+)"/g)].map((m) => `ppt/${target(m[1])}`)
}

function partAt(zip, pos) {
  const part = slideParts(zip)[pos - 1]
  if (!part) throw new Error(`Không có slide ở vị trí ${pos}`)
  return part
}
const relsOf = (part) => part.replace(/slides\/(slide\d+\.xml)$/, 'slides/_rels/$1.rels')

export const slideCount = (zip) => slideParts(zip).length
export const getSlide = (zip, pos) => zip.file(partAt(zip, pos)).asText()
export const setSlide = (zip, pos, xml) => void zip.file(partAt(zip, pos), xml)

const nextId = (xml) => Math.max(1, ...[...xml.matchAll(/<p:cNvPr id="(\d+)"/g)].map((m) => Number(m[1]))) + 1
const append = (xml, shape) => xml.replace('</p:spTree>', `${shape}</p:spTree>`)
const xfrm = ({ x, y, cx, cy }, ns = 'a') => `<${ns}:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></${ns}:xfrm>`
const solid = (c) => `<a:solidFill><a:srgbClr val="${c}"/></a:solidFill>`
const lineXml = (color, w = 12700, dash) => (color ? `<a:ln w="${w}">${solid(color)}${dash ? `<a:prstDash val="${dash}"/>` : ''}</a:ln>` : '<a:ln><a:noFill/></a:ln>')

const TITLE_SP = /<p:sp>(?:(?!<\/p:sp>)[\s\S])*?<p:ph type="(?:title|ctrTitle)"[\s\S]*?<\/p:sp>/

/** Text của các đoạn trong một khối XML (nối run, mỗi đoạn một dòng, bỏ đoạn rỗng). */
const parasText = (x) =>
  (x.match(/<a:p>[\s\S]*?<\/a:p>/g) ?? []).map((p) => [...p.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decodeXml(m[1])).join('')).filter(Boolean).join('\n')

/** Text của placeholder tiêu đề (nối các run, các đoạn cách nhau bằng xuống dòng). */
export function getTitle(xml) {
  const sp = xml.match(TITLE_SP)?.[0]
  if (!sp) throw new Error('Slide không có placeholder tiêu đề (title/ctrTitle)')
  return parasText(sp)
}

/** Paragraph DrawingML. item: chuỗi hoặc {text, bold, size, color, level, spc}. */
function para(item, opts, bullet) {
  const it = typeof item === 'string' ? { text: item } : item
  const size = it.size ?? opts.size ?? 16
  const align = it.align ?? opts.align
  if (!it.text) return `<a:p>${align ? `<a:pPr algn="${align}"/>` : ''}<a:endParaRPr lang="vi-VN" sz="${Math.round(size * 100)}" dirty="0"/></a:p>`
  const bold = it.bold ?? opts.bold
  const color = it.color ?? opts.color
  const lvl = it.level ?? 0
  const pPr = bullet
    ? `<a:pPr marL="${285750 + lvl * 285750}" indent="-285750"${align ? ` algn="${align}"` : ''}><a:buFont typeface="Arial"/><a:buChar char="${lvl ? '–' : '•'}"/></a:pPr>`
    : align ? `<a:pPr algn="${align}"/>` : ''
  const rPr = `<a:rPr lang="vi-VN" sz="${Math.round(size * 100)}"${bold ? ' b="1"' : ''}${it.spc ? ` spc="${it.spc}"` : ''} dirty="0">${color ? solid(color) : ''}</a:rPr>`
  return `<a:p>${pPr}<a:r>${rPr}<a:t>${esc(it.text)}</a:t></a:r></a:p>`
}

/**
 * Thay text của placeholder tiêu đề (title/ctrTitle) bằng một run. Không có opts: giữ rPr của run đầu.
 * opts: box (đặt lại vị trí/kích thước), size (pt), bold, color (hex), align (l|ctr|r, mặc định l), anchor (t|ctr|b), spc (giãn chữ).
 * Ném lỗi nếu slide không có placeholder tiêu đề.
 */
export function setTitle(xml, text, opts) {
  if (!/<p:ph type="(?:title|ctrTitle)"/.test(xml)) throw new Error('Slide không có placeholder tiêu đề (title/ctrTitle)')
  return xml.replace(TITLE_SP, (sp) => {
    if (!opts) {
      const rPr = (sp.match(/<a:rPr[^>]*?(?:\/>|>[\s\S]*?<\/a:rPr>)/)?.[0] ?? '<a:rPr lang="vi-VN"/>').replace(/ err="1"/, '')
      return sp.replace(/<a:p>[\s\S]*<\/a:p>/, `<a:p><a:r>${rPr}<a:t>${esc(text)}</a:t></a:r></a:p>`)
    }
    let out = sp
    if (opts.box) {
      const spPr = `<p:spPr>${xfrm(opts.box)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>`
      out = out.includes('<p:spPr/>') ? out.replace('<p:spPr/>', spPr) : out.replace(/<p:spPr>[\s\S]*?<\/p:spPr>/, spPr)
    }
    const anchor = opts.anchor ? ` anchor="${opts.anchor}"` : ''
    out = out.replace(/<a:bodyPr[^>]*?(?:\/>|>[\s\S]*?<\/a:bodyPr>)/, `<a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0"${anchor}><a:normAutofit/></a:bodyPr>`)
    const p = para({ text, size: opts.size, bold: opts.bold, color: opts.color, spc: opts.spc }, { align: opts.align ?? 'l' }, false)
    return out.replace(/<a:p>[\s\S]*<\/a:p>/, p)
  })
}

function textShape(xml, box, items, opts, bullet) {
  const id = nextId(xml)
  const list = Array.isArray(items) ? items : [items]
  const sp =
    `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="TextBox ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr>${xfrm(box)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>` +
    `<p:txBody><a:bodyPr wrap="square" rtlCol="0"${opts.anchor ? ` anchor="${opts.anchor}"` : ''}><a:normAutofit/></a:bodyPr><a:lstStyle/>${list.map((i) => para(i, opts, bullet)).join('')}</p:txBody></p:sp>`
  return append(xml, sp)
}

/** Thêm text box. text: chuỗi hoặc mảng đoạn. opts: size (pt), bold, color (hex), align (l|ctr|r), anchor (t|ctr|b). */
export const addTextBox = (xml, box, text, opts = {}) => textShape(xml, box, text, opts, false)

/** Thêm danh sách gạch đầu dòng. items: chuỗi hoặc {text, level}. */
export const addBullets = (xml, box, items, opts = {}) => textShape(xml, box, items, opts, true)

/**
 * Thêm bảng (style mặc định "Medium Style 2 – Accent 1"). opts: header (true), size (pt, 11), colWidths (EMU), rowHeights (EMU),
 * headerFill / headerColor (hex), anchor (t|ctr|b, mặc định ctr). Ô: chuỗi hoặc {text, fill, bold, color, align, size}.
 */
export function addTable(xml, box, rows, opts = {}) {
  const { header = true, size = 11, anchor = 'ctr' } = opts
  const id = nextId(xml)
  const cols = Math.max(...rows.map((r) => r.length))
  const widths = opts.colWidths ?? Array.from({ length: cols }, () => Math.floor(box.cx / cols))
  const heights = opts.rowHeights ?? rows.map(() => Math.floor(box.cy / rows.length))
  const cell = (raw, head) => {
    const c = raw != null && typeof raw === 'object' ? raw : { text: raw }
    const bold = c.bold ?? head
    const color = c.color ?? (head ? opts.headerColor : undefined)
    const fill = c.fill ?? (head ? opts.headerFill : undefined)
    const pPr = c.align ? `<a:pPr algn="${c.align}"/>` : ''
    return `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p>${pPr}<a:r><a:rPr lang="vi-VN" sz="${Math.round((c.size ?? size) * 100)}"${bold ? ' b="1"' : ''} dirty="0">${color ? solid(color) : ''}</a:rPr>` +
      `<a:t>${esc(c.text ?? '')}</a:t></a:r></a:p></a:txBody><a:tcPr marL="72000" marR="72000" marT="36000" marB="36000" anchor="${anchor}">${fill ? solid(fill) : ''}</a:tcPr></a:tc>`
  }
  const trs = rows.map((r, ri) => `<a:tr h="${heights[ri]}">${Array.from({ length: cols }, (_, ci) => cell(r[ci], header && ri === 0)).join('')}</a:tr>`)
  const frame =
    `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id}" name="Table ${id}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>` +
    `${xfrm(box, 'p')}<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table">` +
    `<a:tbl><a:tblPr firstRow="${header ? 1 : 0}" bandRow="1"><a:tableStyleId>{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}</a:tableStyleId></a:tblPr>` +
    `<a:tblGrid>${widths.map((w) => `<a:gridCol w="${w}"/>`).join('')}</a:tblGrid>${trs.join('')}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`
  return append(xml, frame)
}

/**
 * Thêm hình (rect, roundRect, ellipse, chevron, homePlate…) có thể kèm chữ.
 * opts: geom, fill, line (hex, không có = không viền), lineW (EMU), radius (0–50000, cho roundRect), text (chuỗi/mảng đoạn như addTextBox),
 * size, bold, color, align, anchor (t|ctr|b), inset (EMU, mặc định 72000).
 */
export function addShape(xml, box, opts = {}) {
  const id = nextId(xml)
  const geom = opts.geom ?? 'rect'
  const av = geom === 'roundRect' && opts.radius != null ? `<a:gd name="adj" fmla="val ${opts.radius}"/>` : ''
  const ins = opts.inset ?? 72000
  const list = opts.text == null ? [] : Array.isArray(opts.text) ? opts.text : [opts.text]
  const paras = list.length ? list.map((i) => para(i, opts, false)).join('') : '<a:p><a:endParaRPr lang="vi-VN" dirty="0"/></a:p>'
  const sp =
    `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${opts.name ?? `Shape ${id}`}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr>${xfrm(box)}<a:prstGeom prst="${geom}"><a:avLst>${av}</a:avLst></a:prstGeom>${opts.fill ? solid(opts.fill) : '<a:noFill/>'}${lineXml(opts.line, opts.lineW)}</p:spPr>` +
    `<p:txBody><a:bodyPr wrap="square" lIns="${ins}" tIns="${ins}" rIns="${ins}" bIns="${ins}" rtlCol="0" anchor="${opts.anchor ?? 't'}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${paras}</p:txBody></p:sp>`
  return append(xml, sp)
}

/** Thêm đường thẳng từ `from` tới `to` ({x, y} EMU). opts: color, width (EMU), arrow ('end'|'both'), dash (vd 'dash'). */
export function addLine(xml, from, to, opts = {}) {
  const id = nextId(xml)
  const flip = `${to.x < from.x ? ' flipH="1"' : ''}${to.y < from.y ? ' flipV="1"' : ''}`
  const box = { x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), cx: Math.abs(to.x - from.x), cy: Math.abs(to.y - from.y) }
  const head = opts.arrow === 'both' ? '<a:headEnd type="triangle"/>' : ''
  const tail = opts.arrow ? '<a:tailEnd type="triangle"/>' : ''
  const ln = `<a:ln w="${opts.width ?? 19050}">${solid(opts.color ?? '475569')}${opts.dash ? `<a:prstDash val="${opts.dash}"/>` : ''}${head}${tail}</a:ln>`
  const cxn =
    `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id}" name="Connector ${id}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr>` +
    `<p:spPr><a:xfrm${flip}><a:off x="${box.x}" y="${box.y}"/><a:ext cx="${box.cx}" cy="${box.cy}"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom>${ln}</p:spPr></p:cxnSp>`
  return append(xml, cxn)
}

const maxNum = (zip, re) => Math.max(0, ...Object.keys(zip.files).map((n) => re.exec(n)?.[1]).filter(Boolean).map(Number))
const nextRid = (rels) => `rId${Math.max(0, ...[...rels.matchAll(/Id="rId(\d+)"/g)].map((m) => Number(m[1]))) + 1}`
const EMPTY_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`

function ensurePngDefault(zip) {
  const ct = zip.file(CT).asText()
  if (!/Extension="png"/i.test(ct)) zip.file(CT, ct.replace(/(<Types[^>]*>)/, '$1<Default Extension="png" ContentType="image/png"/>'))
}

/** Chèn ảnh PNG vào slide ở vị trí pos. opts.line: màu viền (hex). Trả về rId của ảnh trong slide đó. */
export function addPicture(zip, pos, pngPath, box, opts = {}) {
  const part = partAt(zip, pos)
  const media = `image${maxNum(zip, /^ppt\/media\/image(\d+)\./) + 1}.png`
  zip.file(`ppt/media/${media}`, fs.readFileSync(pngPath))
  ensurePngDefault(zip)
  const relsPart = relsOf(part)
  const rels = zip.file(relsPart)?.asText() ?? EMPTY_RELS
  const rid = nextRid(rels)
  zip.file(relsPart, rels.replace('</Relationships>', `<Relationship Id="${rid}" Type="${REL}/image" Target="../media/${media}"/></Relationships>`))
  const xml = zip.file(part).asText()
  const id = nextId(xml)
  const pic =
    `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="Picture ${id}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>` +
    `<p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>` +
    `<p:spPr>${xfrm(box)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${opts.line ? lineXml(opts.line) : ''}</p:spPr></p:pic>`
  zip.file(part, append(xml, pic))
  return rid
}

const NOTES_BODY = /(<p:sp>(?:(?!<\/p:sp>)[\s\S])*?<p:ph type="body"[\s\S]*?<p:txBody>[\s\S]*?<a:lstStyle\/>)[\s\S]*?(<\/p:txBody><\/p:sp>)/

/** Part ghi chú của slide ở vị trí pos, hoặc null. */
function notesPartOf(zip, pos) {
  const rels = zip.file(relsOf(partAt(zip, pos)))?.asText() ?? ''
  const t = /<Relationship [^>]*\/notesSlide"[^>]*Target="\.\.\/notesSlides\/([^"]+)"/.exec(rels)?.[1] ?? /<Relationship [^>]*Target="\.\.\/notesSlides\/([^"]+)"[^>]*\/notesSlide"/.exec(rels)?.[1]
  return t ? `ppt/notesSlides/${t}` : null
}

function newNotesXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
    '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>' +
    '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg" idx="2"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp>' +
    '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/>' +
    '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="vi-VN"/></a:p></p:txBody></p:sp>' +
    '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>'
}

/** Ghi chú người thuyết trình cho slide ở vị trí pos (tạo part ghi chú nếu chưa có). text: chuỗi hoặc mảng đoạn. */
export function setNotes(zip, pos, text) {
  const part = partAt(zip, pos)
  let notes = notesPartOf(zip, pos)
  if (!notes) {
    notes = `ppt/notesSlides/notesSlide${maxNum(zip, /^ppt\/notesSlides\/notesSlide(\d+)\.xml$/) + 1}.xml`
    const file = path.posix.basename(notes)
    zip.file(notes, newNotesXml())
    zip.file(`ppt/notesSlides/_rels/${file}.rels`, EMPTY_RELS.replace('</Relationships>',
      `<Relationship Id="rId1" Type="${REL}/notesMaster" Target="../notesMasters/notesMaster1.xml"/><Relationship Id="rId2" Type="${REL}/slide" Target="../slides/${path.posix.basename(part)}"/></Relationships>`))
    zip.file(CT, zip.file(CT).asText().replace('</Types>', `<Override PartName="/${notes}" ContentType="${NOTES_CT}"/></Types>`))
    const rels = zip.file(relsOf(part))?.asText() ?? EMPTY_RELS
    zip.file(relsOf(part), rels.replace('</Relationships>', `<Relationship Id="${nextRid(rels)}" Type="${REL}/notesSlide" Target="../notesSlides/${file}"/></Relationships>`))
  }
  const list = Array.isArray(text) ? text : [text]
  const paras = list.map((t) => `<a:p><a:r><a:rPr lang="vi-VN" dirty="0"/><a:t>${esc(t)}</a:t></a:r></a:p>`).join('')
  const xml = zip.file(notes).asText()
  if (!NOTES_BODY.test(xml)) throw new Error(`Ghi chú ${notes} không có placeholder body`)
  zip.file(notes, xml.replace(NOTES_BODY, `$1${paras}$2`))
}

/** Text ghi chú của slide ở vị trí pos ('' nếu không có). */
export function notesText(zip, pos) {
  const notes = notesPartOf(zip, pos)
  if (!notes) return ''
  const body = NOTES_BODY.exec(zip.file(notes).asText())?.[0] ?? ''
  return parasText(body)
}

/** Nhân bản slide ở vị trí pos (không kèm ghi chú). opts.after: chèn sau vị trí này (mặc định cuối). Trả về vị trí slide mới. */
export function duplicateSlide(zip, pos, opts = {}) {
  const src = partAt(zip, pos)
  const n = maxNum(zip, /^ppt\/slides\/slide(\d+)\.xml$/) + 1
  const part = `ppt/slides/slide${n}.xml`
  zip.file(part, zip.file(src).asText())
  const srcRels = zip.file(relsOf(src))?.asText()
  if (srcRels) zip.file(relsOf(part), srcRels.replace(/<Relationship [^>]*\/notesSlide"[^>]*\/>/g, ''))

  const ct = zip.file(CT).asText()
  zip.file(CT, ct.replace('</Types>', `<Override PartName="/${part}" ContentType="${SLIDE_CT}"/></Types>`))
  const prels = zip.file(PRES_RELS).asText()
  const rid = nextRid(prels)
  zip.file(PRES_RELS, prels.replace('</Relationships>', `<Relationship Id="${rid}" Type="${REL}/slide" Target="slides/slide${n}.xml"/></Relationships>`))

  const pres = zip.file(PRES).asText()
  const ids = [...pres.matchAll(/<p:sldId id="(\d+)"/g)].map((m) => Number(m[1]))
  const entries = pres.match(/<p:sldIdLst>([\s\S]*?)<\/p:sldIdLst>/)[1].match(/<p:sldId [^>]*\/>/g)
  const at = Math.min(opts.after ?? entries.length, entries.length)
  entries.splice(at, 0, `<p:sldId id="${Math.max(...ids) + 1}" r:id="${rid}"/>`)
  zip.file(PRES, pres.replace(/<p:sldIdLst>[\s\S]*?<\/p:sldIdLst>/, `<p:sldIdLst>${entries.join('')}</p:sldIdLst>`))
  return at + 1
}

/** Ghi zip ra file (tạo thư mục nếu cần). */
export function save(zip, outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }))
}
