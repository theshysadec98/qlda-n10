import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractText, decodeXml } from './text.mjs'
import { ORIGINALS } from './paths.mjs'

test('decodeXml handles named and numeric entities', () => {
  assert.equal(decodeXml('BA &amp; UI &lt;x&gt; &quot;a&quot; &apos;b&apos; &#273;&#x1EA1;'), 'BA & UI <x> "a" \'b\' đạ')
})

test('docx: body text joined per paragraph, runs merged, entities decoded', async () => {
  const t = await extractText(ORIGINALS.minutes)
  assert.match(t, /BIÊN BẢN HỌP LẦN 1/)
  assert.match(t, /BA & UI\/UX Designer/)
  assert.match(t, /Nguyễn Xuân Tiến/)
  assert.match(t, /Tình trạng tham dự: Đầy đủ 4\/6 thành viên/)
})

test('docx: footer parts are included', async () => {
  const t = await extractText(ORIGINALS.report)
  assert.match(t, /PHẦN X: KẾT QUẢ ĐẠT ĐƯỢC/)
  assert.match(t, /Nguyễn Văn A/)
  assert.match(t.trim().split('\n').at(-1), /^1$/) // footer1.xml page-number text comes last
})

test('pptx: slide runs merged and slides in numeric order', async () => {
  const t = await extractText(ORIGINALS.slides)
  assert.match(t, /PHÂN CÔNG CÔNG VIỆC CÁC THÀNH VIÊN/)
  const i2 = t.indexOf('GIỚI THIỆU THÀNH VIÊN')
  const i10 = t.indexOf('SẢN PHẨM NỘP')
  assert.ok(i2 >= 0 && i10 > i2, 'slide10 after slide2')
})

test('xlsx: shared strings and numeric cell values', async () => {
  const t = await extractText(ORIGINALS.xlsx)
  assert.match(t, /Tên công việc/)
  assert.match(t, /Lê Văn B/)
  assert.match(t, /46090/)
})

test('unsupported extension throws', async () => {
  await assert.rejects(() => extractText('x.pdf'), /Unsupported/)
})
