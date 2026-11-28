const COMBINING_MARKS = /[̀-ͯ]/g

/** Lower-cases and strips Vietnamese diacritics so "Hà Nội" matches a search for "ha noi". */
export function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
}

/** Up to two upper-case initials from the last words of a Vietnamese name ("Nguyễn Thu Hà" → "TH"). */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return words
    .slice(-2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('')
}
