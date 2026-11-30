import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildWeeklyMinutes } from './build-weekly-minutes.mjs'
import { extractText } from './lib/text.mjs'
import { FORBIDDEN } from './check.mjs'
import { WEEKLY_MEETINGS } from './content/weekly.mjs'
import { WBS } from './content/plan.mjs'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'weekly-'))

for (const m of WEEKLY_MEETINGS) {
  const file = path.join(dir, `lan${m.no}.docx`)
  buildWeeklyMinutes(m.no, file)
  const text = await extractText(file)

  test(`lần ${m.no}: ngày, mọi hạng mục rà soát và việc cần làm đều có mặt`, () => {
    assert.ok(text.includes(`BIÊN BẢN HỌP LẦN ${m.no}`))
    assert.ok(text.includes(`ngày ${m.date}`))
    assert.ok(m.review.length > 0 && m.next.length > 0)
    for (const t of [...m.review, ...m.next]) assert.ok(text.includes(t.task), t.no)
    assert.ok(text.includes(`ngày ${m.deadline}`))
  })

  test(`lần ${m.no}: không còn nội dung template cảng biển; còn chỗ chèn ảnh; mục vướng mắc có nội dung`, () => {
    assert.deepEqual(FORBIDDEN.filter((w) => text.includes(w)), [])
    assert.ok(m.issues.length >= 3)
    for (const i of m.issues) assert.ok(text.includes(i.slice(0, 40)), i)
    assert.ok(text.includes('[chèn ảnh]'))
  })
}

test('việc tuần sau của lần 2 chính là việc rà soát của lần 3; hai lần không trùng hạng mục', () => {
  const [a, b] = WEEKLY_MEETINGS
  assert.deepEqual(a.next.map((t) => t.no), b.review.map((t) => t.no))
  assert.deepEqual(a.review.filter((t) => b.review.includes(t)), [])
  for (const t of [...a.next, ...b.next]) assert.ok(WBS.includes(t))
})
