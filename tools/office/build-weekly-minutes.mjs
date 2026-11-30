// Sinh biên bản họp tuần lần 2 và lần 3 (4.Tai_lieu_khac/Group_10_Bien_ban_hop_Lan2.docx, ..._Lan3.docx).
// Dùng lại styles/numbering/footer của template biên bản lần 1, thay toàn bộ thân văn bản (nội dung ở content/weekly.mjs).
// Chạy: `node build-weekly-minutes.mjs [thư-mục-đầu-ra]` (mặc định 4.Tai_lieu_khac).
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadDocx, p, table, replaceBody, save } from './lib/docx.mjs'
import { ORIGINALS, TARGETS } from './lib/paths.mjs'
import { PROJECT, MEMBERS } from './content/project.mjs'
import { WEEKLY_MEETINGS, byOwner } from './content/weekly.mjs'

const SZ = 13
const BULLET = 2 // numId dấu đầu dòng trong template
const h4 = (t) => p(t, { style: 'Heading4', bold: true, size: SZ, color: '000000', spacingAfter: 40 })
const h5 = (t) => p(t, { bold: true, size: SZ, spacingAfter: 40 })
const bullet = (label, text) => p([{ text: label, bold: true }, { text: ` ${text}` }], { numId: BULLET, size: SZ, spacingAfter: 0 })
const plain = (t, o = {}) => p(t, { size: SZ, spacingAfter: 60, ...o })
const fileName = (no) => `Group_10_Bien_ban_hop_Lan${no}.docx`

/** Bỏ ảnh Smart Port của template (relationship + file media) vì thân văn bản mới không dùng. */
function dropTemplateImages(zip, xml) {
  const RELS = 'word/_rels/document.xml.rels'
  let rels = zip.file(RELS).asText()
  for (const [, rid] of xml.matchAll(/r:embed="(rId\d+)"/g)) {
    const rel = new RegExp(`<Relationship [^>]*Id="${rid}"[^>]*/>`).exec(rels)
    if (!rel) continue
    zip.remove(`word/${/Target="([^"]+)"/.exec(rel[0])[1]}`)
    rels = rels.replace(rel[0], '')
  }
  zip.file(RELS, rels)
}

function body(m) {
  const members = table(
    [['Thành viên', 'Vai trò', 'Có mặt'], ...MEMBERS.map((x) => [x.name, x.role, m.participants])],
    { widths: [3000, 3600, 2415], size: 11 },
  )
  const review = table(
    [['Mã', 'Hạng mục', 'Người thực hiện', 'Kết quả'], ...m.review.map((t) => [t.no, t.task, t.owner, t.status])],
    { widths: [700, 4600, 2115, 1600], size: 11 },
  )
  const todo = table(
    [['Mã', 'Việc cần làm', 'Người thực hiện', 'Người review', 'Hạn', 'Trạng thái'],
      ...m.next.map((t) => [t.no, t.task, t.owner, t.reviewer, t.end, t.status])],
    { widths: [600, 3300, 1500, 1500, 1050, 1065], size: 10 },
  )
  const perOwner = byOwner(m.next).map(({ member, tasks }) =>
    bullet(`${member.role} (${member.short}):`, tasks.map((t) => `${t.no} ${t.task}`).join('; ') + '.'))
  const note = m.draft
    ? 'Bản nháp soạn trước ngày họp: mục 2 và các mục để [cần điền] nhóm bổ sung sau buổi họp; kết quả rà soát và việc cần làm lấy từ bảng phân công (WBS).'
    : 'Mục 3 và 6 lấy từ bảng phân công (WBS); giờ họp, hình thức, người dự và vướng mắc thực tế do nhóm bổ sung ([cần điền]).'
  return [
    p(`BIÊN BẢN HỌP LẦN ${m.no}`, { style: 'Heading3', bold: true, size: SZ, color: '000000', spacingAfter: 60 }),
    plain(`${PROJECT.shortName} – ${PROJECT.team} – ${PROJECT.course}`, { italic: true }),
    plain(note, { italic: true }),
    h4('1. THÀNH PHẦN'),
    members,
    h4('2. NGÀY HỌP'),
    bullet('Thời gian:', `${m.time}, ${m.weekday}, ngày ${m.date}`),
    bullet('Hình thức:', m.form),
    bullet('Tình trạng tham dự:', `${m.attendance} thành viên`),
    bullet('Mục đích:', m.purpose),
    h4('3. NỘI DUNG'),
    h5('3.1. Rà soát kết quả đã hoàn thành'),
    review,
    h5('3.2. Vướng mắc, rủi ro và đề xuất'),
    plain(m.issues),
    h5(`3.3. Phân công nhiệm vụ ${m.nextLabel}`),
    ...perOwner,
    h4('4. HÌNH ẢNH / VIDEOS'),
    plain('[chèn ảnh]', { align: 'center' }),
    h4('5. KẾT LUẬN'),
    ...m.conclusions.map((c) => p(c, { numId: BULLET, size: SZ, spacingAfter: 0 })),
    h4('6. VIỆC CẦN LÀM SAU HỌP'),
    plain(`Hạn hoàn thành: trước 18h00 ngày ${m.deadline}.`),
    todo,
  ].join('')
}

export function buildWeeklyMinutes(no, outPath = TARGETS[`minutes${no}`]) {
  const m = WEEKLY_MEETINGS.find((x) => x.no === no)
  if (!m) throw new Error(`Không có biên bản lần ${no}`)
  const { zip, xml } = loadDocx(ORIGINALS.minutes)
  dropTemplateImages(zip, xml)
  replaceBody(zip, body(m))
  save(zip, outPath)
  return outPath
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ? path.resolve(process.argv[2]) : null
  for (const { no } of WEEKLY_MEETINGS) console.log(`Đã ghi ${buildWeeklyMinutes(no, dir ? path.join(dir, fileName(no)) : undefined)}`)
}
