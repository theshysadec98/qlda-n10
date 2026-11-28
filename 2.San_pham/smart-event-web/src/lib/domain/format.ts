import { format } from 'date-fns'

/** Integer VND as "1.250.000 ₫" (dot thousands, regular space; Intl would emit NBSP). */
export function formatVnd(n: number): string {
  const grouped = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${n < 0 ? '-' : ''}${grouped} ₫`
}

const trimmed = (n: number): string => n.toFixed(1).replace(/\.0$/, '').replace('.', ',')

/** Compact VND for chart axes: "15 k", "250 tr", "1,2 tỷ". */
export function formatVndShort(n: number): string {
  const abs = Math.abs(n)
  if (abs >= 1e9) return `${trimmed(n / 1e9)} tỷ`
  if (abs >= 1e6) return `${trimmed(n / 1e6)} tr`
  if (abs >= 1e3) return `${trimmed(n / 1e3)} k`
  return String(Math.round(n))
}

/** ISO string as dd/MM/yyyy in local time. */
export function formatDate(iso: string): string {
  return format(new Date(iso), 'dd/MM/yyyy')
}

/** ISO string as dd/MM/yyyy HH:mm in local time. */
export function formatDateTime(iso: string): string {
  return format(new Date(iso), 'dd/MM/yyyy HH:mm')
}

/** ISO string as HH:mm in local time. */
export function formatTime(iso: string): string {
  return format(new Date(iso), 'HH:mm')
}
