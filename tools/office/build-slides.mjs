// Sinh slide thuyết trình (3.Slide/Nhom_10_Slide.pptx) từ template gốc: giữ theme, master, layout và tiêu đề của 10 slide,
// thêm nội dung bằng hình/bảng pptx gốc (sửa được trong PowerPoint), chèn 2 slide sau slide 8 ("Demo luồng chính", "Quản lý rủi ro")
// và ghi chú người thuyết trình cho mọi slide. Chạy: `node build-slides.mjs [đường-dẫn-đầu-ra]`.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadPptx, duplicateSlide, getSlide, setSlide, setNotes, slideCount, save } from './lib/pptx.mjs'
import { ORIGINALS, TARGETS, SCREENSHOTS_DIR } from './lib/paths.mjs'
import { Slide } from './content/slides/kit.mjs'
import { cover, members, assignments } from './content/slides/s-intro.mjs'
import { overview, timeline } from './content/slides/s-plan.mjs'
import { budget, raci } from './content/slides/s-cost.mjs'
import { architecture, demo, risks } from './content/slides/s-build.mjs'
import { results, deliverables } from './content/slides/s-result.mjs'
import { speakerNotes } from './content/slides/notes.mjs'

/** Tiêu đề của 2 slide chèn thêm sau slide 8 của template. */
export const EXTRA_TITLES = ['DEMO LUỒNG CHÍNH', 'QUẢN LÝ RỦI RO']

/** Hàm dựng theo thứ tự trình chiếu (12 slide). Slide 1 là trang bìa; các slide còn lại gọi s.title() để giữ/đặt tiêu đề. */
const BUILDERS = [
  cover, members, assignments, overview, timeline, budget, raci, architecture,
  (s, ctx) => demo(s.title(EXTRA_TITLES[0]), ctx),
  (s) => risks(s.title(EXTRA_TITLES[1])),
  results, deliverables,
]

/** Bỏ p14:creationId của slide nhân bản (PowerPoint dùng id này để phân biệt slide). */
const dropCreationId = (xml) => xml.replace(/<p:extLst><p:ext uri="\{BB962C8B-B14F-4D97-AF65-F5344CB8AC3E\}">[\s\S]*?<\/p:extLst>/, '')

/** Build slide. opts.dirs.screenshots đổi thư mục ảnh prototype. Trả về {outPath, slides}. */
export function buildSlides(outPath = TARGETS.slides, opts = {}) {
  const ctx = { dirs: { screenshots: opts.dirs?.screenshots ?? SCREENSHOTS_DIR } }
  const zip = loadPptx(ORIGINALS.slides)
  for (const after of [8, 9]) {
    const pos = duplicateSlide(zip, 8, { after })
    setSlide(zip, pos, dropCreationId(getSlide(zip, pos)))
  }
  if (slideCount(zip) !== BUILDERS.length) throw new Error(`Template có ${slideCount(zip)} slide, cần ${BUILDERS.length}`)
  const notes = speakerNotes()
  BUILDERS.forEach((build, i) => {
    const s = new Slide(zip, i + 1)
    build(s, ctx)
    s.done()
    setNotes(zip, i + 1, notes[i])
  })
  save(zip, outPath)
  return { outPath, slides: slideCount(zip) }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2]
  const r = buildSlides(out ? path.resolve(out) : TARGETS.slides)
  console.log(`Đã ghi ${r.outPath}: ${r.slides} slide`)
}
