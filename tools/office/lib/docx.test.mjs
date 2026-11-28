import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import PizZip from 'pizzip'
import { esc, loadDocx, listStyles, p, heading, table, image, addImage, replaceBody, save, pageBreak, pngSize } from './docx.mjs'
import { extractText } from './text.mjs'
import { ORIGINALS } from './paths.mjs'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'office-docx-'))
// 1x1 transparent PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

test('esc escapes XML specials', () => {
  assert.equal(esc(`a & b < c > "d" 'e'`), 'a &amp; b &lt; c &gt; &quot;d&quot; &apos;e&apos;')
  assert.equal(esc(42), '42')
})

test('p builds an escaped paragraph with style/bold/align and line breaks', () => {
  const x = p('BA & UX\nDòng 2', { style: 'Heading2', bold: true, align: 'center' })
  assert.match(x, /^<w:p>/)
  assert.match(x, /<w:pStyle w:val="Heading2"\/>/)
  assert.match(x, /<w:jc w:val="center"\/>/)
  assert.match(x, /<w:b\/>/)
  assert.match(x, /BA &amp; UX/)
  assert.match(x, /<w:br\/>/)
  assert.ok(!x.includes('BA & UX'))
})

test('p accepts runs (bold label + normal value)', () => {
  const x = p([{ text: 'Thời gian: ', bold: true }, { text: '22h00' }])
  assert.equal((x.match(/<w:r>/g) || []).length, 2)
  assert.match(x, /<w:b\/><\/w:rPr><w:t xml:space="preserve">Thời gian: <\/w:t>/)
})

test('heading uses the template heading style ids', () => {
  assert.match(heading('PHẦN I', 1), /<w:pStyle w:val="Heading1"\/>/)
  assert.match(heading('1.1 Thành viên', 2), /<w:pStyle w:val="Heading2"\/>/)
  assert.throws(() => heading('x', 7), /level/)
})

test('table renders header row, borders, escaped cells', () => {
  const x = table([['STT', 'Tên & vai trò'], [1, 'PM <lead>']], { header: true })
  assert.match(x, /^<w:tbl>/)
  assert.match(x, /<w:tblHeader\/>/)
  assert.match(x, /<w:tblBorders>/)
  assert.equal((x.match(/<w:tr>/g) || []).length, 2)
  assert.match(x, /Tên &amp; vai trò/)
  assert.match(x, /PM &lt;lead&gt;/)
  assert.match(table([['a']], { header: false, style: 'Table1' }), /<w:tblStyle w:val="Table1"\/>/)
})

test('listStyles returns the real template style ids', async () => {
  const { zip } = loadDocx(ORIGINALS.report)
  const ids = listStyles(zip).map((s) => s.id)
  for (const id of ['Normal', 'Heading1', 'Heading2', 'Heading3', 'TOC1', 'ListParagraph']) assert.ok(ids.includes(id), id)
  const s = listStyles(zip).find((x) => x.id === 'Heading1')
  assert.deepEqual(s, { id: 'Heading1', name: 'heading 1', type: 'paragraph' })
})

test('pngSize reads IHDR', () => {
  const dir = tmp()
  const f = path.join(dir, 'a.png')
  fs.writeFileSync(f, PNG)
  assert.deepEqual(pngSize(f), { width: 1, height: 1 })
})

test('replaceBody + addImage + save produce a valid docx that keeps the final sectPr', async () => {
  const dir = tmp()
  const png = path.join(dir, 'pic.png')
  fs.writeFileSync(png, PNG)
  const { zip, xml } = loadDocx(ORIGINALS.minutes)
  const oldSect = xml.match(/<w:sectPr[\s\S]*<\/w:sectPr>(?=\s*<\/w:body>)/)[0]
  const rel1 = addImage(zip, png)
  const rel2 = addImage(zip, png)
  assert.notEqual(rel1, rel2)
  replaceBody(zip, heading('Tiêu đề & thử', 3) + p('Nội dung') + image(rel1, 914400, 914400) + pageBreak() + table([['A', 'B']]))
  const out = path.join(dir, 'out.docx')
  save(zip, out)

  const z2 = new PizZip(fs.readFileSync(out))
  const doc = z2.file('word/document.xml').asText()
  assert.ok(doc.includes(oldSect), 'final sectPr kept')
  assert.equal((doc.match(/<w:sectPr/g) || []).length, 1)
  assert.ok(!doc.includes('BIÊN BẢN HỌP LẦN 1'), 'old body removed')
  assert.match(doc, new RegExp(`r:embed="${rel1}"`))
  const rels = z2.file('word/_rels/document.xml.rels').asText()
  const target = rels.match(new RegExp(`Id="${rel1}"[^>]*Target="([^"]+)"`))?.[1] ?? rels.match(new RegExp(`Target="([^"]+)"[^>]*Id="${rel1}"`))?.[1]
  assert.ok(target && z2.file(`word/${target}`), `media part exists: ${target}`)
  assert.match(z2.file('[Content_Types].xml').asText(), /Extension="png"/)
  const text = await extractText(out)
  assert.match(text, /Tiêu đề & thử/)
  assert.match(text, /Nội dung/)
})

test('addImage adds png Default to [Content_Types] when missing', () => {
  const dir = tmp()
  const png = path.join(dir, 'pic.png')
  fs.writeFileSync(png, PNG)
  const { zip } = loadDocx(ORIGINALS.report)
  assert.ok(!/Extension="png"/.test(zip.file('[Content_Types].xml').asText()))
  addImage(zip, png)
  assert.equal((zip.file('[Content_Types].xml').asText().match(/Extension="png"/g) || []).length, 1)
  addImage(zip, png)
  assert.equal((zip.file('[Content_Types].xml').asText().match(/Extension="png"/g) || []).length, 1)
})
