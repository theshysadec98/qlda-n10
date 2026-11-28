import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evm, rowBudget, weeklyLabour, overtimeTotal, overtimeCost, OVERTIME, NON_LABOUR_TO_DATE } from './evm.mjs'
import { BUDGET, budgetTotal, budgetContingency, WBS, PHASES, PROJECT, MEMBERS } from './project.mjs'
import { parseDate } from '../lib/format.mjs'

test('EVM at the report date is internally consistent and derived from BUDGET/WBS/OVERTIME', () => {
  const e = evm()
  const weekly = BUDGET.lines.filter((l) => l.group === 'Nhân công').reduce((s, l) => s + l.unitPrice, 0)
  assert.equal(e.weeks, 3)
  assert.equal(e.weeklyLabour, weekly)
  assert.equal(e.BAC, budgetTotal())
  assert.ok(e.PV > weekly * e.weeks - 1 && e.PV < e.BAC)
  assert.equal(e.EV, e.EVdue + e.EVearly)
  assert.equal(e.AC, e.PV + e.overtime, 'AC = planned labour + overtime actually worked (non-labour as planned)')
  assert.equal(e.SV, e.EV - e.PV)
  assert.equal(e.CV, e.EV - e.AC)
  assert.equal(e.SPI, e.EV / e.PV)
  assert.equal(e.CPI, e.EV / e.AC)
  assert.equal(e.ETC, e.BAC - e.PV, 'bottom-up ETC: the not-yet-scheduled budget (labour is paid per week)')
  assert.equal(e.EAC, e.AC + e.ETC)
  assert.equal(e.VAC, e.BAC - e.EAC)
  for (const x of NON_LABOUR_TO_DATE) assert.ok(BUDGET.lines.some((l) => x.item.test(l.item)))
})

test('every due item at 10/12 is done; finished phase-6 rows add their budgeted value; in-progress rows add nothing', () => {
  const e = evm()
  const at = parseDate(PROJECT.reportDate)
  assert.equal(e.doneItems, e.dueItems)
  assert.equal(e.EVdue, e.PV)
  const early = WBS.filter((r) => r.actualEnd && parseDate(r.end) > at)
  assert.equal(e.earlyItems, early.length)
  assert.ok(early.length >= 1 && early.every((r) => r.phase === 6), early.map((r) => r.no).join(','))
  assert.ok(Math.abs(e.EVearly - early.reduce((s, r) => s + rowBudget(r), 0)) < 1e-6)
  assert.ok(e.EV > e.PV && e.SPI > 1)
})

test('overtime is recorded in AC: CPI stays within 1,1–1,3; the overrun (VAC < 0) is covered by the contingency', () => {
  const e = evm()
  assert.ok(e.overtime > 0 && e.overtime === overtimeTotal())
  assert.ok(e.CPI >= 1.1 && e.CPI <= 1.3, `CPI ${e.CPI}`)
  assert.ok(e.VAC < 0 && -e.VAC === e.overtime)
  assert.ok(-e.VAC < budgetContingency())
  assert.equal(e.contingencyLeft, budgetContingency() + e.VAC)
  for (const o of OVERTIME.entries) {
    assert.ok(MEMBERS.some((m) => m.name === o.member), o.member)
    assert.ok(o.hours > 0 && o.hours <= 60, o.member)
    assert.ok(overtimeCost(o) > 0)
  }
})

test('rowBudget splits the phase labour (phase days / 7 weeks) evenly over the rows of the phase', () => {
  const p6 = PHASES.find((p) => p.no === 6)
  const rows = WBS.filter((r) => r.phase === 6)
  const days = (parseDate(p6.end) - parseDate(p6.start)) / 86400000 + 1
  const sum = rows.reduce((s, r) => s + rowBudget(r), 0)
  assert.ok(Math.abs(sum - (weeklyLabour() * days) / 7) < 1e-6)
})

test('EVM before the project starts is zero and never divides by zero', () => {
  const e = evm(PROJECT.start)
  assert.equal(e.weeks, 0)
  assert.equal(e.overtime, 0)
  assert.ok(Number.isFinite(e.SPI) && Number.isFinite(e.CPI) && Number.isFinite(e.EAC))
})
