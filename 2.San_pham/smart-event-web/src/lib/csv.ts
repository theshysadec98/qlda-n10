/** Excel needs a UTF-8 BOM to show Vietnamese characters correctly. */
export const CSV_BOM = '\uFEFF'

function quote(field: string): string {
  return /[",\r\n]/.test(field) ? `"${field.replace(/"/g, '""')}"` : field
}

/** Rows as CSV text: BOM, CRLF line ends, fields quoted when they contain a comma, quote or newline. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  return CSV_BOM + rows.map((row) => row.map(quote).join(',')).join('\r\n')
}

/**
 * Parses CSV text (RFC 4180 subset): optional BOM, CRLF or LF, quoted fields with `""` escapes and
 * embedded newlines. Blank lines are skipped; an unterminated quote runs to the end of the text.
 */
export function parseCsv(text: string): string[][] {
  const src = text.startsWith(CSV_BOM) ? text.slice(1) : text
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let touched = false
  const endField = () => {
    row.push(field)
    field = ''
  }
  const endRow = () => {
    endField()
    if (touched || row.some((f) => f !== '')) rows.push(row)
    row = []
    touched = false
  }
  for (let i = 0; i < src.length; i++) {
    const ch = src.charAt(i)
    if (inQuotes) {
      if (ch !== '"') field += ch
      else if (src.charAt(i + 1) === '"') {
        field += '"'
        i++
      } else inQuotes = false
    } else if (ch === '"') {
      inQuotes = true
      touched = true
    } else if (ch === ',') {
      touched = true
      endField()
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && src.charAt(i + 1) === '\n') i++
      endRow()
    } else field += ch
  }
  if (field !== '' || touched || row.length > 0) endRow()
  return rows
}
