// Số liệu suy ra từ content/ (không nhập tay) dùng chung cho các phần của báo cáo.
import fs from 'node:fs'
import path from 'node:path'
import { MEMBERS, PHASES, WBS, ROLES, MODULES, ADMIN_MODULE, PROJECT, BACKEND, DONE, DOING, PLANNED } from '../project.mjs'
import { parseDate, formatDate, addDays } from '../../lib/format.mjs'
import { ROOT } from '../../lib/paths.mjs'

export const REAL_PHASES = PHASES.filter((p) => p.no != null)
export const DONE_PHASES = REAL_PHASES.filter((p) => p.status === 'Hoàn thành')
export const PLANNED_PHASES = REAL_PHASES.filter((p) => p.status === PLANNED)
/** Giai đoạn đang làm (một phần hạng mục đã hoàn thành sớm). */
export const DOING_PHASES = REAL_PHASES.filter((p) => p.status === DOING)
/** Hạng mục WBS đã hoàn thành tại ngày báo cáo (gồm hạng mục làm sớm) và hạng mục còn là kế hoạch. */
export const DONE_ROWS = WBS.filter((r) => r.status === DONE)
export const PLANNED_ROWS = WBS.filter((r) => r.status !== DONE)
/** Hạng mục chưa đến hạn kế hoạch nhưng đã hoàn thành (tiến độ thực tế ghi nhận có ngày kết thúc). */
export const EARLY_ROWS = WBS.filter((r) => r.actualEnd && parseDate(r.end) > parseDate(PROJECT.reportDate))
/** Hạng mục đang làm (đã bắt đầu theo tiến độ thực tế ghi nhận, chưa kết thúc). */
export const IN_PROGRESS_ROWS = WBS.filter((r) => r.status === DOING)
/** Nhãn dùng trong bảng cho ngày thực tế. */
export const ACTUAL_LABEL = 'Tiến độ thực tế ghi nhận'
/** Ngày thực tế dạng chữ: "dd/MM/yyyy – dd/MM/yyyy" hoặc "đang làm từ dd/MM/yyyy". */
export const actualText = (r) => (r.actualEnd ? `${r.actualStart} – ${r.actualEnd}` : `đang làm từ ${r.actualStart}`)

/**
 * Ngày thực hiện của một hạng mục: theo tiến độ thực tế ghi nhận nếu có (đã xong: review = kết thúc thực tế; đang làm: chỉ thay
 * ngày bắt đầu), ngược lại ngày kế hoạch.
 */
export const doneView = (r) =>
  r.actualEnd ? { ...r, start: r.actualStart, reviewAt: r.actualEnd, end: r.actualEnd } : r.actual ? { ...r, start: r.actualStart } : r

export const memberShort = (name) => MEMBERS.find((m) => m.name === name)?.short ?? name
export const wbsOf = (name) => WBS.filter((r) => r.owner === name)
export const wbsInPhase = (no) => WBS.filter((r) => r.phase === no)
export const byNo = (no) => {
  const r = WBS.find((x) => x.no === no)
  if (!r) throw new Error(`Không có WBS ${no}`)
  return r
}

/**
 * Chữ RACI của thành viên trong một giai đoạn, suy ra từ WBS: R thực hiện ít nhất một hạng mục; A là PM (giải trình mọi giai đoạn);
 * C review hạng mục của người khác; I được thông báo. Có thể ghép (A/R, A/C).
 */
export function raciOf(member, phaseNo) {
  const pm = MEMBERS.find((m) => m.role === 'PM')
  const rows = wbsInPhase(phaseNo)
  const letters = []
  if (member.name === pm.name) letters.push('A')
  if (rows.some((r) => r.owner === member.name)) letters.push('R')
  else if (rows.some((r) => r.reviewer === member.name)) letters.push('C')
  return letters.length ? letters.join('/') : 'I'
}

/** "20/11/2026" ≤ ngày ≤ "10/12/2026" (từng ngày). */
export function daysBetween(start, end) {
  const out = []
  for (let d = start; parseDate(d) <= parseDate(end); d = addDays(d, 1)) out.push(d)
  return out
}

const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
export const weekday = (d) => WEEKDAY[parseDate(d).getUTCDay()]

/** Tuần thứ k (1-based) tính từ ngày bắt đầu dự án; trả về [đầu tuần, cuối tuần]. */
export function projectWeeks() {
  return Array.from({ length: PROJECT.durationWeeks }, (_, k) => [addDays(PROJECT.start, k * 7), addDays(PROJECT.start, k * 7 + 6)])
}

/** Giai đoạn có giao với tuần [a, b] không. */
export const overlaps = (p, [a, b]) => parseDate(p.start) <= parseDate(b) && parseDate(p.end) >= parseDate(a)

/** Nhật ký thi công: mỗi ngày liệt kê hạng mục WBS bắt đầu / review / hoàn thành (hạng mục đã xong hoặc đang làm, theo ngày thực hiện). */
export function constructionLog(from = PROJECT.start, to = PROJECT.reportDate) {
  const rows = [...DONE_ROWS, ...IN_PROGRESS_ROWS].map(doneView)
  return daysBetween(from, to).map((d) => {
    const events = []
    for (const r of rows) {
      if (r.start === d) events.push({ kind: 'Bắt đầu', r })
      if (r.reviewAt === d && r.reviewAt !== r.end) events.push({ kind: 'Review', r })
      if (r.end === d) events.push({ kind: 'Hoàn thành', r })
    }
    const ongoing = rows.filter((r) => parseDate(r.start) < parseDate(d) && parseDate(r.end) > parseDate(d) && r.reviewAt !== d)
    return { date: d, events, ongoing }
  })
}

/** Ma trận phân quyền đọc thẳng từ prototype (src/lib/permissions.ts) để báo cáo khớp với app. */
export function readPermissions() {
  const src = fs.readFileSync(path.join(ROOT, '2.San_pham', 'smart-event-web', 'src', 'lib', 'permissions.ts'), 'utf8')
  const block = /PERMISSIONS: Record<Role, Grants> = \{([\s\S]*?)\n\}/.exec(src)?.[1]
  if (!block) throw new Error('Không đọc được PERMISSIONS trong permissions.ts')
  const all = [...MODULES.map((m) => m.key), ADMIN_MODULE.key]
  const out = {}
  for (const line of block.split('\n')) {
    const m = /^\s*(\w+): (.*?),?\s*$/.exec(line)
    if (!m) continue
    const [, role, rhs] = m
    if (rhs.trim() === 'ORGANIZER_GRANTS') {
      if (!/if \(key !== 'admin'\) grants\[key\] = 'manage'/.test(src)) throw new Error('ORGANIZER_GRANTS đổi quy tắc, cần cập nhật data.mjs')
      out[role] = Object.fromEntries(all.filter((k) => k !== 'admin').map((k) => [k, 'manage']))
    } else out[role] = Object.fromEntries([...rhs.matchAll(/(\w+): '(view|manage)'/g)].map((g) => [g[1], g[2]]))
  }
  for (const r of ROLES) if (!out[r.key]) throw new Error(`Thiếu quyền của role ${r.key}`)
  return out
}

/** Viết thường chữ cái đầu (giữ nguyên viết tắt như UAT, ERD, UI). */
export const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1)

export { formatDate }

/**
 * Endpoint REST đọc thẳng từ mã nguồn backend (@Get/Post/Put/Patch/DeleteMapping trong các controller) để báo cáo khớp với code.
 * Trả về [{module, endpoints: ["GET /events", …]}] (đường dẫn tính từ /api/v1) theo thứ tự package.
 */
export function readEndpoints() {
  const base = path.join(ROOT, BACKEND.path, 'src', 'main', 'java', 'vn', 'nhom10', 'smartevent')
  const out = []
  for (const mod of fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'common').map((d) => d.name).sort()) {
    const dir = path.join(base, mod)
    const eps = []
    for (const f of fs.readdirSync(dir, { recursive: true }).filter((x) => /Controller\.java$/.test(x))) {
      const src = fs.readFileSync(path.join(dir, f), 'utf8')
      // @RequestMapping(Constants.API_PREFIX + "/auth") → "/auth"; đường dẫn in ra tính từ /api/v1
      const prefix = /@RequestMapping\(\s*Constants\.API_PREFIX(?:\s*\+\s*"([^"]*)")?\s*\)/.exec(src)
      if (!prefix) throw new Error(`${mod}/${f}: không đọc được @RequestMapping(Constants.API_PREFIX …)`)
      for (const m of src.matchAll(/@(Get|Post|Put|Patch|Delete)Mapping\(\s*"([^"]*)"/g)) eps.push(`${m[1].toUpperCase()} ${prefix[1] ?? ''}${m[2]}`)
    }
    out.push({ module: mod, endpoints: eps })
  }
  return out
}
