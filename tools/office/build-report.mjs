// Sinh báo cáo dự án (1.Bao_cao/Nhom_10_Bao_cao.docx) từ template gốc: giữ styles, numbering, footer số trang của template,
// thay toàn bộ thân văn bản bằng trang bìa + mục lục (field TOC) + PHẦN I…X (content/report/p01..p10.mjs).
// Có LibreOffice thì build 2 lượt: lượt 1 để hỏi số trang của từng heading, lượt 2 điền sẵn số trang vào mục lục.
// Chạy: `node build-report.mjs [đường-dẫn-đầu-ra] [--no-pages]`.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadDocx, save } from './lib/docx.mjs'
import { ORIGINALS, TARGETS, OUT_DIR, SCREENSHOTS_DIR } from './lib/paths.mjs'
import { headingPages } from './lib/lo-pages.mjs'
import { createCtx } from './content/report/kit.mjs'
import { cover, toc } from './content/report/front.mjs'
import p01 from './content/report/p01.mjs'
import p02 from './content/report/p02.mjs'
import p03 from './content/report/p03.mjs'
import p04 from './content/report/p04.mjs'
import p05 from './content/report/p05.mjs'
import p06 from './content/report/p06.mjs'
import p07 from './content/report/p07.mjs'
import p08 from './content/report/p08.mjs'
import p09 from './content/report/p09.mjs'
import p10 from './content/report/p10.mjs'

export const PARTS = [p01, p02, p03, p04, p05, p06, p07, p08, p09, p10]
export const DIAGRAM_DIR = path.join(OUT_DIR, 'diagrams')

/** Chỉnh nhẹ style của template: Heading 2 về 14pt (template để 18pt, to hơn Heading 1), thêm style TOC2. */
function patchStyles(zip) {
  const f = 'word/styles.xml'
  let x = zip.file(f).asText()
  x = x.replace(/(<w:style [^>]*w:styleId="Heading2"[\s\S]*?<w:sz w:val=")36("\/><w:szCs w:val=")36(")/, '$128$228$3')
  if (!/w:styleId="TOC2"/.test(x)) {
    x = x.replace(
      '</w:styles>',
      '<w:style w:type="paragraph" w:styleId="TOC2"><w:name w:val="toc 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="39"/><w:unhideWhenUsed/><w:pPr><w:spacing w:after="100"/><w:ind w:left="280"/></w:pPr></w:style></w:styles>',
    )
  }
  zip.file(f, x)
}

/** rId của footer mặc định trong sectPr của template (footer có field PAGE). */
const footerRelOf = (xml) => /<w:footerReference w:type="default" r:id="(rId\d+)"\/>/.exec(xml)?.[1] ?? (() => { throw new Error('Template không có footer') })()

/** Một lượt build; pages: số trang của từng heading (theo thứ tự) hoặc null. Trả về {headings, counts}. */
function buildOnce(outPath, pages, dirs) {
  const { zip, xml } = loadDocx(ORIGINALS.report)
  patchStyles(zip)
  const ctx = createCtx({ zip, dirs, footerRel: footerRelOf(xml) })
  const parts = PARTS.map((part) => part(ctx)).join('')
  const body = cover() + ctx.endCover() + toc(ctx.headings, pages) + parts + ctx.finalSectPr()
  const start = xml.indexOf('<w:body>') + '<w:body>'.length
  zip.file('word/document.xml', xml.slice(0, start) + body + xml.slice(xml.lastIndexOf('</w:body>')))
  save(zip, outPath)
  return { headings: ctx.headings, counts: ctx.counts() }
}

/** Danh sách heading LibreOffice đọc được khớp từng dòng (cấp và nội dung) với heading đã dựng. */
export const sameHeadings = (lo, ours) =>
  lo.length === ours.length && lo.every((h, i) => h.level === ours[i].level && h.text.trim() === ours[i].text.replaceAll('**', '').trim())

/**
 * Build báo cáo. opts.pages=false bỏ bước hỏi LibreOffice (test nhanh); opts.dirs đổi thư mục ảnh.
 * Trả về {outPath, pageCount (null nếu không có LibreOffice), figures, tables, headings}.
 */
export function buildReport(outPath = TARGETS.report, opts = {}) {
  const dirs = opts.dirs ?? { diagrams: DIAGRAM_DIR, screenshots: SCREENSHOTS_DIR }
  const first = buildOnce(outPath, null, dirs)
  let pageCount = null
  if (opts.pages !== false) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'report-pages-'))
    try {
      // Dựng bản không có dòng ghi chú F9 (số trang tạm) để đo đúng bố cục cuối.
      const tmp = path.join(dir, 'pass1.docx')
      buildOnce(tmp, first.headings.map(() => '0'), dirs)
      const info = headingPages(tmp)
      if (info && sameHeadings(info.headings, first.headings)) {
        buildOnce(outPath, info.headings.map((h) => h.page), dirs)
        pageCount = info.pages
      } else {
        console.warn(`Cảnh báo: ${info ? 'danh sách heading LibreOffice trả về không khớp' : 'không chạy được LibreOffice'} — mục lục để trống số trang, cần nhấn F9 trong Word.`)
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
  return { outPath, pageCount, ...first.counts, headings: first.headings }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const out = args.find((a) => !a.startsWith('--'))
  const r = buildReport(out ? path.resolve(out) : TARGETS.report, { pages: !args.includes('--no-pages') })
  console.log(`Đã ghi ${r.outPath}: ${r.figures} hình, ${r.tables} bảng, ${r.headings.length} heading, ${r.pageCount ?? '?'} trang (LibreOffice)`)
}
