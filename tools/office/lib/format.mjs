// Định dạng tiền và ngày dùng chung cho mọi file hồ sơ (khớp với prototype).

/** Số nguyên VND dạng "1.250.000 ₫" (dấu chấm phân nghìn, khoảng trắng thường) — giống hệt src/lib/domain/format.ts của app. */
export function formatVnd(n) {
  const grouped = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${n < 0 ? '-' : ''}${grouped} ₫`
}

const DATE_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/

/** "dd/MM/yyyy" → Date lúc 00:00 UTC (UTC để exceljs ghi đúng ngày, không lệch múi giờ). Ném lỗi nếu sai định dạng hoặc ngày không tồn tại. */
export function parseDate(s) {
  const m = DATE_RE.exec(String(s))
  if (!m) throw new Error(`Ngày không đúng dd/MM/yyyy: "${s}"`)
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
    throw new Error(`Ngày không tồn tại (dd/MM/yyyy): "${s}"`)
  }
  return date
}

const pad = (n) => String(n).padStart(2, '0')

/** Date → "dd/MM/yyyy" (đọc theo UTC, cặp với parseDate). */
export function formatDate(date) {
  return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`
}

/** Cộng/trừ ngày trên chuỗi "dd/MM/yyyy". */
export function addDays(s, days) {
  const d = parseDate(s)
  d.setUTCDate(d.getUTCDate() + days)
  return formatDate(d)
}

/** start ≤ s ≤ end (bao gồm hai đầu), tất cả là "dd/MM/yyyy". */
export function isWithin(s, start, end) {
  const t = parseDate(s).getTime()
  return t >= parseDate(start).getTime() && t <= parseDate(end).getTime()
}
