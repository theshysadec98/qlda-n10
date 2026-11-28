import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { loadWorkbook, writeRows, saveWorkbook } from './xlsx.mjs'
import { extractText } from './text.mjs'
import { ORIGINALS } from './paths.mjs'

test('loadWorkbook reads the template header row', async () => {
  const wb = await loadWorkbook(ORIGINALS.xlsx)
  const ws = wb.worksheets[0]
  assert.equal(ws.getCell('B2').value, 'Tên công việc')
})

test('writeRows writes values, copies per-column style from a template row, clears leftovers', async () => {
  const wb = await loadWorkbook(ORIGINALS.xlsx)
  const ws = wb.worksheets[0]
  const styleB4 = JSON.stringify(ws.getCell('B4').style)
  const last = writeRows(ws, 3, [
    ['I', 'Khởi động & lập kế hoạch', null, 'Cả nhóm'],
    [1, 'Họp khởi động', 'Chi tiết', 'Bùi Thị Thanh Bình', 'Lý Minh Hoàng', new Date(Date.UTC(2026, 10, 20))],
  ], { styleRow: 4, clearTo: 60, cols: 10 })
  assert.equal(last, 4)
  assert.equal(ws.getCell('B3').value, 'Khởi động & lập kế hoạch')
  assert.equal(ws.getCell('D4').value, 'Bùi Thị Thanh Bình')
  assert.equal(JSON.stringify(ws.getCell('B4').style), styleB4)
  assert.equal(ws.getCell('B10').value, null, 'old template rows cleared')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-xlsx-'))
  const out = path.join(dir, 'o.xlsx')
  await saveWorkbook(wb, out)
  const t = await extractText(out)
  assert.match(t, /Họp khởi động/)
  assert.ok(!t.includes('Lê Văn B'), 'old names gone after clear')
})
