// Sinh biên bản họp lần 1 (SmartEvent) từ template Smart Port: sửa thẳng text trong XML của template,
// giữ nguyên font, numbering, bảng, heading. Đoạn cần thêm được nhân bản từ đoạn cùng loại.
// Chạy: `node build-minutes.mjs [đường-dẫn-đầu-ra]` (mặc định ghi đè TARGETS.minutes).
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadDocx, esc, save } from './lib/docx.mjs'
import { ORIGINALS, TARGETS } from './lib/paths.mjs'
import { PROJECT, MEMBERS, MODULES, MODULE_CLUSTERS, KICKOFF_TECH_STACK, MEETINGS } from './content/project.mjs'

const T_RE = /(<w:t(?:\s[^>]*)?>)([^<]*)(<\/w:t>)/g
const P_RE = /<w:p[ >][\s\S]*?<\/w:p>/g

/** Thay text của các <w:t> trong một đoạn, theo thứ tự (giữ nguyên run/định dạng). */
function setTexts(pXml, texts) {
  let i = 0
  const out = pXml.replace(T_RE, (_, open, __, close) => {
    if (i >= texts.length) throw new Error(`Đoạn có nhiều <w:t> hơn số text cung cấp: ${texts}`)
    return `${open}${esc(texts[i++])}${close}`
  })
  if (i !== texts.length) throw new Error(`Đoạn chỉ có ${i} <w:t>, cần ${texts.length}: ${texts}`)
  return out
}

let paraSeq = 0x1000
/** Nhân bản một đoạn với text mới và paraId mới (tránh trùng w14:paraId). */
function cloneWith(pXml, texts) {
  const id = (0x10000000 + paraSeq++).toString(16).toUpperCase().padStart(8, '0')
  return setTexts(pXml, texts).replace(/w14:paraId="[0-9A-Fa-f]{8}"/, `w14:paraId="${id}"`)
}

const memberByName = (name) => {
  const m = MEMBERS.find((x) => x.name === name)
  if (!m) throw new Error(`Không có thành viên: ${name}`)
  return m
}

/** Danh sách bullet "nhãn đậm + nội dung": đoạn mẫu đầu / giữa / cuối của danh sách gốc (khoảng cách đoạn khác nhau). */
const bullets = ([first, mid, last], items) =>
  items.map(([label, body], k) => cloneWith(k === 0 ? first : k === items.length - 1 ? last : mid, [label, ` ${body}`])).join('')

export function buildMinutes(outPath = TARGETS.minutes) {
  paraSeq = 0x1000
  const meeting = MEETINGS[0]
  const { zip, xml } = loadDocx(ORIGINALS.minutes)
  const paras = [...xml.matchAll(P_RE)].map((m) => ({ start: m.index, end: m.index + m[0].length, xml: m[0] }))
  const text = (i) => [...paras[i].xml.matchAll(T_RE)].map((m) => m[2]).join('')
  // Neo theo nội dung template để lệch cấu trúc thì dừng ngay, không sửa nhầm đoạn.
  const expect = [[0, 'BIÊN BẢN HỌP LẦN 1'], [23, '2. NGÀY HỌP'], [26, 'Tình trạng tham dự'], [27, '3. NỘI DUNG'], [29, 'Smart Port'],
    [35, '3.2.'], [41, '3.3.'], [48, '4. HÌNH ẢNH'], [50, '5. KẾT LUẬN'], [54, '']]
  for (const [i, s] of expect) if (!text(i).includes(s)) throw new Error(`Template lệch cấu trúc tại đoạn ${i} (cần "${s}", có "${text(i)}")`)

  const rep = new Map()
  const set = (i, texts) => rep.set(i, setTexts(paras[i].xml, texts))

  // 1. Thành phần (bảng 6 dòng: đoạn 5..22, mỗi dòng 3 ô)
  MEMBERS.forEach((m, k) => {
    const base = 5 + k * 3
    set(base, [m.name])
    set(base + 1, [m.role])
    set(base + 2, [m.kickoffDuties ?? m.duties]) // biên bản ghi nhiệm vụ như đã chốt tại buổi họp
  })

  // 2. Ngày họp
  set(24, ['Thời gian:', ` ${meeting.time}, ${meeting.weekday}, ngày ${meeting.date}`])
  set(25, ['Hình thức:', ` ${meeting.form}`])
  rep.set(26, cloneWith(paras[25].xml, ['Tình trạng tham dự:', ` Đầy đủ ${meeting.attendance} thành viên`]) +
    cloneWith(paras[26].xml, ['Thành viên tham dự:', ` ${meeting.participants}`]))

  // 3.1 Mục tiêu và phạm vi
  set(29, ['Xây dựng ', PROJECT.name,
    ` nhằm số hóa toàn bộ quy trình tổ chức sự kiện cho ${PROJECT.client}: kế hoạch, bán vé, check-in QR/NFC, nhân sự, nhà cung cấp, tài trợ, ngân sách, IoT và AI.`])
  set(30, [`Các phân hệ cốt lõi dự kiến triển khai (${MODULES.length} phân hệ, nhóm thành ${MODULE_CLUSTERS.length} cụm):`])
  const label = (key) => MODULES.find((x) => x.key === key)?.label ?? (() => { throw new Error(`Thiếu phân hệ ${key}`) })()
  const clusterItems = MODULE_CLUSTERS.map((c) => [`${c.label}:`, `${c.modules.map(label).join(', ')}${c.note ? `; ${c.note}` : ''}.`])
  rep.set(31, bullets([31, 32, 34].map((i) => paras[i].xml), clusterItems))
  for (const i of [32, 33, 34]) rep.set(i, '')

  // 3.2 Công nghệ
  rep.set(36, bullets([36, 37, 40].map((i) => paras[i].xml), KICKOFF_TECH_STACK.map((t) => [`${t.layer}:`, `${t.tech}.`])))
  for (const i of [37, 38, 39, 40]) rep.set(i, '')

  // 3.3 Phân công giai đoạn 1 (đoạn 42..47); hạn 27/11 là hết tuần 1 nên tiêu đề ghi Tuần 1
  set(41, ['3.3. Phân công nhiệm vụ giai đoạn 1 (Tuần 1)'])
  meeting.assignments.forEach((a, k) => {
    const m = memberByName(a.member)
    set(42 + k, [`${m.role} (${m.short}):`, ` ${a.task}`])
  })

  // 4. Hình ảnh: bỏ ảnh Smart Port, để chỗ chèn ảnh
  const imgPara = paras[49].xml
  const imgRun = /<w:r [^>]*>(<w:rPr>[\s\S]*?<\/w:rPr>)<w:drawing>[\s\S]*?<\/w:drawing><\/w:r>/.exec(imgPara)
  if (!imgRun) throw new Error('Không thấy ảnh trong mục 4')
  rep.set(49, imgPara.replace(imgRun[0], `<w:r>${imgRun[1]}<w:t xml:space="preserve">[chèn ảnh]</w:t></w:r>`))
  const rid = /r:embed="(rId\d+)"/.exec(imgRun[0])[1]
  const RELS = 'word/_rels/document.xml.rels'
  const rels = zip.file(RELS).asText()
  const rel = new RegExp(`<Relationship [^>]*Id="${rid}"[^>]*/>`).exec(rels)
  if (rel) {
    const target = /Target="([^"]+)"/.exec(rel[0])[1]
    zip.file(RELS, rels.replace(rel[0], ''))
    if (!new RegExp(`r:(embed|id|link)="${rid}"`).test(xml.replace(imgRun[0], ''))) zip.remove(`word/${target}`)
  }

  // 5. Kết luận
  const endTime = meeting.time.split('–').pop().trim()
  set(51, [meeting.conclusions[0]])
  set(52, ['Deadline hoàn thành công việc Giai đoạn 1:', ` Trước ${meeting.phase1Deadline} để chuẩn bị cho buổi họp rà soát (Review) lần 2.`])
  set(53, [`Cuộc họp kết thúc vào lúc ${endTime} cùng ngày trong sự nhất trí cao của các thành viên tham dự.`])

  let out = ''
  let pos = 0
  paras.forEach((p, i) => {
    out += xml.slice(pos, p.start) + (rep.has(i) ? rep.get(i) : p.xml)
    pos = p.end
  })
  out += xml.slice(pos)
  zip.file('word/document.xml', out)
  save(zip, outPath)
  return outPath
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Đã ghi ${buildMinutes(process.argv[2] ? path.resolve(process.argv[2]) : TARGETS.minutes)}`)
}
