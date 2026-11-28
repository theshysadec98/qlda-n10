import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import PizZip from 'pizzip'
import {
  loadPptx, slideCount, getSlide, setSlide, setTitle, getTitle, addTextBox, addBullets, addTable, addPicture, duplicateSlide, save, emu,
  addShape, addLine, setNotes, notesText,
} from './pptx.mjs'
import { extractText } from './text.mjs'
import { ORIGINALS } from './paths.mjs'

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'office-pptx-'))
const copy = () => {
  const dir = tmp()
  const f = path.join(dir, 'deck.pptx')
  fs.copyFileSync(ORIGINALS.slides, f)
  return { dir, f }
}
const ids = (xml) => [...xml.matchAll(/<p:cNvPr id="(\d+)"/g)].map((m) => Number(m[1]))

test('emu converts cm to EMU', () => {
  assert.equal(emu(1), 360000)
  assert.equal(emu(2.54), 914400)
})

test('slideCount and getSlide follow presentation order', () => {
  const zip = loadPptx(ORIGINALS.slides)
  assert.equal(slideCount(zip), 10)
  assert.match(getSlide(zip, 1), /BÀI TẬP LỚN/)
  assert.match(getSlide(zip, 10), /SẢN PHẨM NỘP/)
})

test('setTitle replaces all title runs with one escaped run', () => {
  const zip = loadPptx(ORIGINALS.slides)
  const x = setTitle(getSlide(zip, 3), 'PHÂN CÔNG & TIẾN ĐỘ')
  assert.match(x, /PHÂN CÔNG &amp; TIẾN ĐỘ/)
  assert.ok(!x.includes('VIỆC CÁC THÀNH VIÊN'))
  assert.match(x, /sz="2800"/, 'keeps first run properties')
})

test('addTextBox / addBullets / addTable append shapes with unique ids and escaped text', () => {
  const zip = loadPptx(ORIGINALS.slides)
  let x = getSlide(zip, 4)
  x = addTextBox(x, { x: emu(1), y: emu(2), cx: emu(10), cy: emu(2) }, ['Dòng 1 & <a>', 'Dòng 2'], { size: 18, bold: true })
  x = addBullets(x, { x: emu(1), y: emu(5), cx: emu(10), cy: emu(4) }, ['Ý 1', 'Ý 2', 'Ý 3'])
  x = addTable(x, { x: emu(12), y: emu(2), cx: emu(10), cy: emu(4) }, [['Cột A', 'Cột B'], ['1', '2']], { header: true })
  const list = ids(x)
  assert.equal(new Set(list).size, list.length, 'ids unique')
  assert.match(x, /Dòng 1 &amp; &lt;a&gt;/)
  assert.equal((x.match(/<a:buChar /g) || []).length, 3)
  assert.match(x, /<a:tbl>/)
  assert.equal((x.match(/<a:gridCol /g) || []).length, 2)
  assert.ok(x.endsWith('</p:sld>'))
  assert.ok(x.indexOf('<a:tbl>') < x.indexOf('</p:spTree>'))
})

test('addPicture + duplicateSlide + save produce a readable deck', async () => {
  const { dir, f } = copy()
  const png = path.join(dir, 'p.png')
  fs.writeFileSync(png, PNG)
  const zip = loadPptx(f)
  setSlide(zip, 4, addTextBox(getSlide(zip, 4), { x: 0, y: 0, cx: emu(5), cy: emu(1) }, 'Nội dung slide 4'))
  addPicture(zip, 4, png, { x: emu(1), y: emu(1), cx: emu(3), cy: emu(3) })
  const n = duplicateSlide(zip, 4)
  assert.equal(n, 11, "appended copy is position 11")
  setSlide(zip, n, setTitle(getSlide(zip, n), 'SLIDE NHÂN BẢN'))
  const n2 = duplicateSlide(zip, 2, { after: 2 })
  assert.equal(n2, 3, "position of the inserted copy")
  const out = path.join(dir, 'out.pptx')
  save(zip, out)

  const z = new PizZip(fs.readFileSync(out))
  const ct = z.file('[Content_Types].xml').asText()
  assert.match(ct, /\/ppt\/slides\/slide11\.xml/)
  assert.match(ct, /\/ppt\/slides\/slide12\.xml/)
  assert.match(ct, /Extension="png"/)
  const rels4 = z.file('ppt/slides/_rels/slide4.xml.rels').asText()
  const media = rels4.match(/Target="\.\.\/media\/([^"]+)"/)[1]
  assert.ok(z.file(`ppt/media/${media}`))
  const rels11 = z.file('ppt/slides/_rels/slide11.xml.rels').asText()
  assert.ok(!/notesSlide/.test(rels11), 'notes not shared with copy')
  assert.match(rels11, /slideLayout/)
  const pres = z.file('ppt/presentation.xml').asText()
  const sldIds = [...pres.matchAll(/<p:sldId id="(\d+)" r:id="(rId\d+)"\/>/g)]
  assert.equal(sldIds.length, 12)
  assert.equal(new Set(sldIds.map((m) => m[1])).size, 12, 'unique sldId')
  assert.equal(new Set(sldIds.map((m) => m[2])).size, 12, 'unique rel id')

  const reopened = loadPptx(out)
  assert.equal(slideCount(reopened), 12)
  assert.match(getSlide(reopened, 3), /GIỚI THIỆU THÀNH VIÊN/, 'copy of slide 2 inserted at position 3')
  assert.match(getSlide(reopened, 12), /SLIDE NHÂN BẢN/, 'appended copy is last')
  const text = await extractText(out)
  assert.match(text, /Nội dung slide 4/)
})

test('setTitle throws when the slide has no title placeholder', () => {
  const xml = '<p:sld><p:cSld><p:spTree><p:sp><p:nvSpPr><p:nvPr/></p:nvSpPr><p:txBody><a:p/></p:txBody></p:sp></p:spTree></p:cSld></p:sld>'
  assert.throws(() => setTitle(xml, 'X'), /placeholder tiêu đề/)
})

test('getTitle joins title runs; setTitle with opts restyles and moves the title', () => {
  const zip = loadPptx(ORIGINALS.slides)
  assert.equal(getTitle(getSlide(zip, 3)), 'PHÂN CÔNG CÔNG VIỆC CÁC THÀNH VIÊN')
  const x = setTitle(getSlide(zip, 4), 'TỔNG QUAN', { box: { x: emu(1), y: emu(0.5), cx: emu(20), cy: emu(1.4) }, size: 26, bold: true, color: '0F172A', align: 'l' })
  assert.match(x, /<a:off x="360000" y="180000"\/><a:ext cx="7200000" cy="504000"\/>/)
  assert.match(x, /<a:pPr algn="l"\/><a:r><a:rPr lang="vi-VN" sz="2600" b="1"/)
  assert.match(x, /srgbClr val="0F172A"/)
  assert.equal(getTitle(x), 'TỔNG QUAN')
})

test('addShape adds a filled geometry with text; addLine adds a connector with arrow and flips', () => {
  const zip = loadPptx(ORIGINALS.slides)
  let x = addShape(getSlide(zip, 4), { x: 0, y: 0, cx: emu(4), cy: emu(2) }, { geom: 'roundRect', fill: '4F46E5', line: 'E2E8F0', text: [{ text: 'A & B', bold: true }], size: 18, color: 'FFFFFF', align: 'ctr', anchor: 'ctr' })
  assert.match(x, /<a:prstGeom prst="roundRect">/)
  assert.match(x, /<a:solidFill><a:srgbClr val="4F46E5"\/><\/a:solidFill><a:ln[^>]*><a:solidFill><a:srgbClr val="E2E8F0"/)
  assert.match(x, /anchor="ctr"/)
  assert.match(x, /A &amp; B/)
  x = addLine(x, { x: emu(5), y: emu(3) }, { x: emu(2), y: emu(1) }, { color: '475569', arrow: 'end', dash: 'dash' })
  assert.match(x, /<p:cxnSp>[\s\S]*<a:xfrm flipH="1" flipV="1"><a:off x="720000" y="360000"\/><a:ext cx="1080000" cy="720000"\/>/)
  assert.match(x, /<a:tailEnd type="triangle"\/>/)
  assert.match(x, /<a:prstDash val="dash"\/>/)
  const list = ids(x)
  assert.equal(new Set(list).size, list.length)
})

test('addTable accepts styled cells and row heights', () => {
  const zip = loadPptx(ORIGINALS.slides)
  const x = addTable(getSlide(zip, 4), { x: 0, y: 0, cx: emu(10), cy: emu(3) },
    [['A', 'B'], [{ text: 'x', fill: 'FEE2E2', bold: true, color: 'B91C1C', align: 'ctr' }, 'y']],
    { size: 14, rowHeights: [emu(1), emu(2)], headerFill: '312E81', headerColor: 'FFFFFF' })
  assert.match(x, /<a:tr h="360000">/)
  assert.match(x, /<a:tr h="720000">/)
  assert.match(x, /<a:pPr algn="ctr"\/><a:r><a:rPr lang="vi-VN" sz="1400" b="1" dirty="0"><a:solidFill><a:srgbClr val="B91C1C"/)
  assert.match(x, /<a:solidFill><a:srgbClr val="FEE2E2"\/><\/a:solidFill><\/a:tcPr>/)
  assert.match(x, /<a:solidFill><a:srgbClr val="312E81"\/><\/a:solidFill><\/a:tcPr>/)
})

test('setNotes writes notes for template and new slides; each notes part is wired both ways', async () => {
  const { dir, f } = copy()
  const zip = loadPptx(f)
  const n = duplicateSlide(zip, 8, { after: 8 })
  setNotes(zip, 1, ['Câu một.', 'Câu hai & ba.'])
  setNotes(zip, n, 'Ghi chú slide mới.')
  setNotes(zip, n, 'Ghi chú slide mới, lần hai.')
  const out = path.join(dir, 'notes.pptx')
  save(zip, out)
  const z = new PizZip(fs.readFileSync(out))
  const rels9 = z.file('ppt/slides/_rels/slide11.xml.rels').asText()
  const target = rels9.match(/Target="\.\.\/notesSlides\/(notesSlide\d+\.xml)"/)[1]
  const notesRels = z.file(`ppt/notesSlides/_rels/${target}.rels`).asText()
  assert.match(notesRels, /Target="\.\.\/slides\/slide11\.xml"/)
  assert.match(notesRels, /notesMaster1\.xml/)
  assert.match(z.file('[Content_Types].xml').asText(), new RegExp(`/ppt/notesSlides/${target}`))
  assert.equal((rels9.match(/\/relationships\/notesSlide"/g) || []).length, 1, 'one notes rel after two calls')
  const text = await extractText(out)
  assert.match(text, /Câu hai &amp; ba\.|Câu hai & ba\./)
  assert.match(text, /lần hai/)
  assert.ok(!/Ghi chú slide mới\.\n/.test(text + '\n'), 'old notes replaced')
  assert.equal(notesText(loadPptx(out), 1), 'Câu một.\nCâu hai & ba.')
})

test('addPicture draws an optional outline', () => {
  const { dir, f } = copy()
  const png = path.join(dir, 'p.png')
  fs.writeFileSync(png, PNG)
  const zip = loadPptx(f)
  addPicture(zip, 2, png, { x: 0, y: 0, cx: emu(2), cy: emu(2) }, { line: 'CBD5E1' })
  assert.match(getSlide(zip, 2), /<p:pic>[\s\S]*<a:ln w="12700"><a:solidFill><a:srgbClr val="CBD5E1"/)
})
