import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatVnd, parseDate, formatDate, addDays, isWithin } from './format.mjs'

test('formatVnd matches the app: dot thousands, regular space, ₫', () => {
  assert.equal(formatVnd(1250000), '1.250.000 ₫')
  assert.equal(formatVnd(0), '0 ₫')
  assert.equal(formatVnd(999), '999 ₫')
  assert.equal(formatVnd(-15000), '-15.000 ₫')
  assert.equal(formatVnd(1234.6), '1.235 ₫')
  assert.ok(!formatVnd(1e9).includes(' '))
})

test('parseDate/formatDate round-trip dd/MM/yyyy as UTC midnight', () => {
  const d = parseDate('06/02/2027')
  assert.equal(d.toISOString(), '2027-02-06T00:00:00.000Z')
  assert.equal(formatDate(d), '06/02/2027')
  assert.equal(formatDate(parseDate('20/11/2026')), '20/11/2026')
})

test('parseDate rejects malformed or impossible dates', () => {
  for (const bad of ['2026-11-20', '6/2/2027', '31/02/2027', '', '00/01/2027', '15/13/2026']) {
    assert.throws(() => parseDate(bad), /dd\/MM\/yyyy/, bad)
  }
})

test('addDays and isWithin work on dd/MM/yyyy strings', () => {
  assert.equal(addDays('31/12/2026', 1), '01/01/2027')
  assert.equal(addDays('01/03/2027', -1), '28/02/2027')
  assert.ok(isWithin('20/11/2026', '20/11/2026', '26/02/2027'))
  assert.ok(isWithin('26/02/2027', '20/11/2026', '26/02/2027'))
  assert.ok(!isWithin('19/11/2026', '20/11/2026', '26/02/2027'))
  assert.ok(!isWithin('27/02/2027', '20/11/2026', '26/02/2027'))
})
