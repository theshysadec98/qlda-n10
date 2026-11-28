// Bộ kiểm tra hồ sơ: đọc text 4 file đích trong ROOT, bắt từ cấm và chuỗi bắt buộc còn thiếu.
// Chạy: `node check.mjs` (hoặc `npm run check`). Exit code 1 nếu có lỗi.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { extractText } from './lib/text.mjs'
import { formatVnd } from './lib/format.mjs'
import { TARGETS, ROOT } from './lib/paths.mjs'
import { PROJECT, MEMBERS, budgetTotal } from './content/project.mjs'

/** Từ cấm (Global Constraints): sót nội dung template cảng biển hoặc tên giả. */
export const FORBIDDEN = [
  'cảng', 'Cảng', 'container', 'Container', 'tàu', 'Tàu', 'cầu bến', 'Smart Port', 'Smart Gate', 'OCR', 'eDO',
  'Nguyễn Văn A', 'Trần Văn B', 'Lê Thị C', 'Đỗ Hải D', 'Phạm Lam E', 'Phan Ngoc F', 'Lê Văn B', 'Đỗ Văn C', 'Trần Thị D', 'Nhóm X',
]

/** Câu cũ khẳng định chưa có backend hoặc chỉ có API giả: không được còn trong hồ sơ (báo cáo, slide, bảng phân công). */
export const STALE_BACKEND_CLAIMS = [
  /chưa có backend/i,
  /backend[^.]{0,80}chưa được xây dựng/i,
  /chưa được xây dựng[^.]{0,40}backend/i,
  /API (giả|mô phỏng) là (duy nhất|lớp API duy nhất)/i,
  /toàn bộ phía máy chủ được thay bằng/i,
  /backend dự kiến/i,
  /backend (theo|là) kế hoạch/i,
  /Lớp API hiện là bản mô phỏng/i,
  /gRPC/,
  /file proto/i,
  /Postman|Newman/,
  /API Gateway/,
  /service-front/,
]

/** File phải phản ánh backend đã xây dựng (biên bản họp lần 1 ghi quyết định ngày 20/11 nên không kiểm tra). */
export const STALE_CHECKED = ['xlsx', 'report', 'slides']

export const FILES = ['minutes', 'xlsx', 'report', 'slides']

/** Chuỗi bắt buộc theo từng file. */
export function requiredStrings() {
  const everywhere = [PROJECT.name, ...MEMBERS.map((m) => m.name)]
  const money = formatVnd(budgetTotal())
  return {
    minutes: everywhere,
    xlsx: everywhere,
    report: [...everywhere, money, PROJECT.reportDate],
    slides: [...everywhere, money],
  }
}

/** Gộp chuỗi khoảng trắng thường (space, tab, xuống dòng) thành một space. NBSP giữ nguyên để bắt sai định dạng tiền. */
export const normalize = (s) => s.replace(/[ \t\r\n]+/g, ' ')

/**
 * texts: {minutes, xlsx, report, slides} → text đã trích (null nếu không đọc được); errors: {file → thông báo lỗi khi đọc}.
 * Trả về [{file, check: 'read'|'forbidden'|'required'|'stale', ok, detail}].
 */
export function runChecks(texts, errors = {}) {
  const req = requiredStrings()
  const results = []
  for (const file of FILES) {
    const raw = texts[file]
    if (raw == null) {
      results.push({ file, check: 'read', ok: false, detail: `không đọc được file${errors[file] ? `: ${errors[file]}` : ''}` })
      continue
    }
    const text = normalize(raw)
    const hits = FORBIDDEN.filter((w) => text.includes(w))
    results.push({ file, check: 'forbidden', ok: hits.length === 0, detail: hits.length ? `từ cấm: ${hits.join(', ')}` : 'không có từ cấm' })
    const missing = req[file].filter((s) => !text.includes(s))
    results.push({ file, check: 'required', ok: missing.length === 0, detail: missing.length ? `thiếu: ${missing.join(' | ')}` : `đủ ${req[file].length} chuỗi bắt buộc` })
    if (STALE_CHECKED.includes(file)) {
      const stale = STALE_BACKEND_CLAIMS.filter((re) => re.test(text))
      results.push({ file, check: 'stale', ok: stale.length === 0, detail: stale.length ? `câu cũ về backend: ${stale.map(String).join(', ')}` : 'không còn câu "chưa có backend"' })
    }
  }
  return results
}

function printTable(results) {
  const rows = results.map((r) => [path.relative(ROOT, TARGETS[r.file]), r.check, r.ok ? 'PASS' : 'FAIL', r.detail])
  const head = ['File', 'Kiểm tra', 'Kết quả', 'Chi tiết']
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)))
  const line = (cells) => cells.map((c, i) => (i === 3 ? c : c.padEnd(w[i]))).join(' | ')
  console.log(line(head))
  console.log(w.map((n, i) => '-'.repeat(i === 3 ? Math.min(n, 40) : n)).join('-+-'))
  for (const r of rows) console.log(line(r))
}

async function main() {
  const texts = {}
  const errors = {}
  for (const f of FILES) {
    texts[f] = await extractText(TARGETS[f]).catch((e) => {
      errors[f] = e.message
      return null
    })
  }
  const results = runChecks(texts, errors)
  printTable(results)
  const failed = results.filter((r) => !r.ok).length
  console.log(failed ? `\nFAIL: ${failed}/${results.length} kiểm tra không đạt.` : `\nPASS: ${results.length}/${results.length} kiểm tra đạt.`)
  process.exitCode = failed ? 1 : 0
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
