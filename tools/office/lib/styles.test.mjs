import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STYLES } from './styles.mjs'
import { loadDocx, listStyles } from './docx.mjs'
import { ORIGINALS } from './paths.mjs'

const ids = (file) => new Set(listStyles(loadDocx(file).zip).map((s) => s.id))

test('every STYLES.report id exists in the report template', () => {
  const have = ids(ORIGINALS.report)
  for (const id of Object.values(STYLES.report.paragraph)) assert.ok(have.has(id), id)
})

test('every STYLES.minutes id exists in the minutes template', () => {
  const have = ids(ORIGINALS.minutes)
  for (const id of [...Object.values(STYLES.minutes.paragraph), STYLES.minutes.table]) assert.ok(have.has(id), id)
})

test('HEADING maps levels 1..6 to HeadingN', () => {
  assert.equal(STYLES.HEADING[1], 'Heading1')
  assert.equal(STYLES.HEADING[6], 'Heading6')
})
