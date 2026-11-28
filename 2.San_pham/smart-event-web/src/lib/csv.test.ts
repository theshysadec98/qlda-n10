import { CSV_BOM, parseCsv, toCsv } from './csv'

describe('toCsv / parseCsv', () => {
  it('writes a BOM, a header row and CRLF line ends', () => {
    const csv = toCsv([['a', 'b'], ['1', '2']])
    expect(csv).toBe(`${CSV_BOM}a,b\r\n1,2`)
  })

  it('quotes commas, quotes and newlines and round-trips them', () => {
    const rows = [['x', 'y'], ['a,b', 'say "hi"'], ['line1\nline2', ''], ['plain', 'Tiếng Việt']]
    const csv = toCsv(rows)
    expect(csv).toContain('"a,b","say ""hi"""')
    expect(csv).toContain('"line1\nline2",')
    expect(parseCsv(csv)).toEqual(rows)
  })

  it('parses CRLF/LF/BOM, skips blank lines and keeps empty fields', () => {
    expect(parseCsv(`${CSV_BOM}a,b,c\r\n1,,3\n\n4,5,6\r\n`)).toEqual([['a', 'b', 'c'], ['1', '', '3'], ['4', '5', '6']])
    expect(parseCsv('')).toEqual([])
  })

  it('parses a quoted field that spans lines and an unterminated quote without throwing', () => {
    expect(parseCsv('a,"b\r\nc",d')).toEqual([['a', 'b\r\nc', 'd']])
    expect(parseCsv('a,"oops')).toEqual([['a', 'oops']])
  })
})
