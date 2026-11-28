// Trích text thuần từ docx/pptx/xlsx (dùng cho bộ kiểm tra và test). Mỗi đoạn/ô một dòng.
import fs from 'node:fs/promises'
import path from 'node:path'
import PizZip from 'pizzip'

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

/** Giải mã entity XML (tên và số). */
export function decodeXml(s) {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, e) => {
    if (e[0] !== '#') return ENTITIES[e]
    return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
  })
}

const byNumber = (a, b) => Number(a.match(/(\d+)\.xml$/)?.[1] ?? 0) - Number(b.match(/(\d+)\.xml$/)?.[1] ?? 0)
const parts = (zip, re) => Object.keys(zip.files).filter((n) => re.test(n)).sort(byNumber)

/** Text của các đoạn (w:p hoặc a:p): nối mọi run trong đoạn, mỗi đoạn một dòng. */
function paragraphs(xml, tag) {
  const out = []
  const pRe = new RegExp(`<${tag}:p[ >][\\s\\S]*?</${tag}:p>`, 'g')
  const tRe = new RegExp(`<${tag}:t(?: [^>]*)?>([^<]*)</${tag}:t>|<${tag}:(tab|br)\\/>`, 'g')
  for (const p of xml.match(pRe) ?? []) {
    let line = ''
    for (const m of p.matchAll(tRe)) line += m[2] === 'tab' ? '\t' : m[2] === 'br' ? '\n' : decodeXml(m[1])
    if (line.trim()) out.push(line)
  }
  return out
}

function docxText(zip) {
  const names = [
    ...parts(zip, /^word\/document\.xml$/),
    ...parts(zip, /^word\/(header|footnotes|endnotes)\d*\.xml$/),
    ...parts(zip, /^word\/footer\d*\.xml$/),
  ]
  return names.flatMap((n) => paragraphs(zip.file(n).asText(), 'w'))
}

function pptxText(zip) {
  const names = [...parts(zip, /^ppt\/slides\/slide\d+\.xml$/), ...parts(zip, /^ppt\/notesSlides\/notesSlide\d+\.xml$/)]
  return names.flatMap((n) => paragraphs(zip.file(n).asText(), 'a'))
}

const siText = (si) => [...si.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map((m) => decodeXml(m[1])).join('')

function xlsxText(zip) {
  const out = []
  const ss = zip.file('xl/sharedStrings.xml')?.asText() ?? ''
  for (const si of ss.match(/<si>[\s\S]*?<\/si>/g) ?? []) out.push(siText(si))
  for (const n of parts(zip, /^xl\/worksheets\/sheet\d+\.xml$/)) {
    for (const c of zip.file(n).asText().matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1]
      const body = c[2] ?? ''
      if (/t="s"/.test(attrs)) continue // đã lấy ở sharedStrings
      if (/t="inlineStr"/.test(attrs)) out.push(siText(body))
      else {
        const v = body.match(/<v>([^<]*)<\/v>/)
        if (v) out.push(decodeXml(v[1]))
      }
    }
  }
  return out.filter((s) => s.trim())
}

/** Trích toàn bộ text của file .docx (thân + header/footer/chú thích), .pptx (slide + ghi chú), .xlsx (chuỗi + giá trị ô). */
export async function extractText(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  const handler = { '.docx': docxText, '.pptx': pptxText, '.xlsx': xlsxText }[ext]
  if (!handler) throw new Error(`Unsupported file type: ${ext}`)
  const zip = new PizZip(await fs.readFile(filePath))
  return handler(zip).join('\n')
}
