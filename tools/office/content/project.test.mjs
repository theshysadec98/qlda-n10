import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  PROJECT, MEMBERS, PHASES, WBS, BUDGET, budgetTotal, budgetSubtotal, budgetByGroup, RISKS, riskLevel,
  MODULES, ROLES, MEETINGS, LATER_MEETINGS, DEMO, TECH_STACK, KICKOFF_TECH_STACK, statusOf, phaseStatusOf,
} from './project.mjs'
import { parseDate, isWithin } from '../lib/format.mjs'
import { FORBIDDEN } from '../check.mjs'

const SPEC_MEMBERS = [
  ['Bùi Thị Thanh Bình', 'PM'],
  ['Nguyễn Xuân Phúc', 'BA & UI/UX Designer'],
  ['Lương Duy Đạt', 'Frontend Developer'],
  ['Lý Minh Hoàng', 'Tech Lead / Backend Engineer'],
  ['Hà Văn Nhân', 'Backend & Database Engineer'],
  ['Nguyễn Xuân Tiến', 'QA / Tester Engineer'],
]
const names = MEMBERS.map((m) => m.name)
const phase = (no) => PHASES.find((p) => p.no === no)

test('PROJECT facts match the spec', () => {
  assert.equal(PROJECT.name, 'Hệ thống Quản lý Sự kiện Thông minh – SmartEvent')
  assert.equal(PROJECT.shortName, 'SmartEvent')
  assert.equal(PROJECT.client, 'Công ty CP Tổ chức Sự kiện Ánh Dương')
  assert.equal(PROJECT.reportDate, '10/12/2026')
  assert.equal(PROJECT.start, '20/11/2026')
  assert.equal(PROJECT.end, '26/02/2027')
})

test('MEMBERS are the 6 real members with spec roles and duties', () => {
  assert.deepEqual(MEMBERS.map((m) => [m.name, m.role]), SPEC_MEMBERS)
  for (const m of MEMBERS) assert.ok(m.duties.length > 40, m.name)
})

test('PHASES reproduce the timeline table (10 phases + Tết break)', () => {
  const rows = PHASES.map((p) => [p.no, p.start, p.end, p.status])
  assert.deepEqual(rows, [
    [1, '20/11/2026', '27/11/2026', 'Hoàn thành'],
    [2, '23/11/2026', '30/11/2026', 'Hoàn thành'],
    [3, '30/11/2026', '04/12/2026', 'Hoàn thành'],
    [4, '01/12/2026', '09/12/2026', 'Hoàn thành'],
    [5, '25/11/2026', '10/12/2026', 'Hoàn thành'],
    [6, '11/12/2026', '08/01/2027', 'Đang làm'],
    [7, '11/01/2027', '29/01/2027', 'Kế hoạch'],
    [8, '01/02/2027', '05/02/2027', 'Kế hoạch'],
    [null, '06/02/2027', '14/02/2027', '—'],
    [9, '15/02/2027', '19/02/2027', 'Kế hoạch'],
    [10, '22/02/2027', '26/02/2027', 'Kế hoạch'],
  ])
  assert.equal(PHASES.find((p) => p.no === null).name, 'Nghỉ Tết Đinh Mùi')
})

test('budgetTotal = sum(qty*unitPrice) * 1.10 rounded to thousands', () => {
  const sum = BUDGET.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0)
  assert.equal(BUDGET.contingencyPct, 10)
  assert.equal(budgetSubtotal(), sum)
  assert.equal(budgetTotal(), Math.round((sum * 1.1) / 1000) * 1000)
  assert.equal(budgetTotal() % 1000, 0)
  const groups = budgetByGroup()
  assert.equal(groups.reduce((s, g) => s + g.amount, 0), sum)
  for (const g of ['Nhân công', 'Hạ tầng cloud', 'Thiết bị IoT/NFC', 'Bản quyền & dịch vụ', 'Đào tạo', 'Quản lý dự án']) {
    assert.ok(groups.some((x) => x.group === g), g)
  }
  for (const l of BUDGET.lines) assert.ok(Number.isInteger(l.qty * l.unitPrice) && l.qty > 0 && l.unitPrice > 0, l.item)
})

test('labor lines cover 6 members x 14 weeks', () => {
  const labor = BUDGET.lines.filter((l) => l.group === 'Nhân công')
  assert.equal(labor.length, 6)
  for (const l of labor) assert.equal(l.qty, 14)
  for (const m of MEMBERS) assert.ok(labor.some((l) => l.item.includes(m.name)), m.name)
})

test('every WBS date is within [20/11/2026, 26/02/2027] and start <= reviewAt <= end', () => {
  assert.ok(WBS.length >= 40 && WBS.length <= 55, `WBS rows: ${WBS.length}`)
  for (const r of WBS) {
    for (const d of [r.start, r.reviewAt, r.end]) assert.ok(isWithin(d, PROJECT.start, PROJECT.end), `${r.no} ${d}`)
    assert.ok(parseDate(r.start) <= parseDate(r.reviewAt) && parseDate(r.reviewAt) <= parseDate(r.end), r.no)
  }
})

test('WBS rows sit inside their phase dates and avoid the Tết break', () => {
  const tet = PHASES.find((p) => p.no === null)
  for (const r of WBS) {
    const ph = phase(r.phase)
    assert.ok(ph, `${r.no} phase ${r.phase}`)
    assert.ok(isWithin(r.start, ph.start, ph.end) && isWithin(r.end, ph.start, ph.end), `${r.no} outside phase ${r.phase}`)
    assert.ok(!isWithin(r.start, tet.start, tet.end) && !isWithin(r.end, tet.start, tet.end), `${r.no} in Tết`)
  }
})

test('WBS status follows statusOf: phase-derived, overridden per row by actual dates; PHASES agree with phaseStatusOf', () => {
  for (const r of WBS) assert.equal(r.status, statusOf(r), r.no)
  for (const p of PHASES.filter((x) => x.no != null)) assert.equal(p.status, phaseStatusOf(WBS.filter((r) => r.phase === p.no)), `phase ${p.no}`)
  for (let n = 1; n <= 10; n++) assert.ok(WBS.some((r) => r.phase === n), `phase ${n} has rows`)
  for (const r of WBS.filter((x) => x.phase <= 5)) assert.equal(r.status, 'Hoàn thành', r.no)
  for (const r of WBS.filter((x) => x.phase >= 7)) assert.equal(r.status, 'Kế hoạch', r.no)
})

test('phase 6: platform/security, events, tickets, check-in done; partners, FE–BE integration, API tests in progress; hardware, real AI, UI polish, monitoring planned', () => {
  const st = (no) => WBS.find((r) => r.no === no).status
  for (const no of ['6.1', '6.2', '6.3', '6.4']) assert.equal(st(no), 'Hoàn thành', no)
  for (const no of ['6.5', '6.9', '6.11']) assert.equal(st(no), 'Đang làm', no)
  for (const no of ['6.6', '6.7', '6.8', '6.10', '6.12']) assert.equal(st(no), 'Kế hoạch', no)
  assert.match(WBS.find((r) => r.no === '6.7').task, /thật/)
  assert.match(WBS.find((r) => r.no === '6.8').task, /AI thật/)
})

test('recorded actual progress: start ≥ first backend commit (WBS 1.3), never after the report date; early rows finish before their plan', async () => {
  const { BACKEND } = await import('./project.mjs')
  assert.deepEqual(WBS.find((r) => r.no === '1.3').actual, [BACKEND.firstCommit, WBS.find((r) => r.no === '1.3').end], 'first commit = base project backend')
  for (const r of WBS) {
    if (!r.actual) {
      assert.equal(r.actualStart, null, r.no)
      continue
    }
    assert.ok(parseDate(r.actualStart) >= parseDate(BACKEND.firstCommit), r.no)
    assert.ok(parseDate(r.actualStart) <= parseDate(PROJECT.reportDate), r.no)
    if (r.actualEnd) {
      assert.equal(r.status, 'Hoàn thành', r.no)
      assert.ok(parseDate(r.actualStart) <= parseDate(r.actualEnd) && parseDate(r.actualEnd) <= parseDate(PROJECT.reportDate), r.no)
      assert.ok(parseDate(r.actualEnd) <= parseDate(r.end), `${r.no} not later than planned`)
    } else assert.equal(r.status, 'Đang làm', r.no)
  }
})

test('dependencies: every row started before its plan begins only after all its inputs are finished', async () => {
  const { DEPENDS_ON } = await import('./project.mjs')
  const byNo = (no) => WBS.find((r) => r.no === no)
  const endOf = (r) => parseDate(r.actualEnd ?? r.end)
  const early = WBS.filter((r) => r.actual && r.phase >= 6)
  assert.ok(early.length > 0)
  for (const r of early) {
    const inputs = DEPENDS_ON[r.no]
    assert.ok(inputs?.length, `${r.no} lists its inputs`)
    for (const i of inputs) {
      assert.ok(byNo(i), `${r.no} input ${i}`)
      assert.ok(parseDate(r.actualStart) >= endOf(byNo(i)), `${r.no} starts ${r.actualStart} before input ${i} ends`)
    }
  }
})

test('statusOf: recorded actual overrides the phase (end → done, no end → in progress); otherwise done phases → done, other phases → planned', () => {
  assert.equal(statusOf({ phase: 1, actual: null }), 'Hoàn thành')
  assert.equal(statusOf({ phase: 6, actual: null }), 'Kế hoạch')
  assert.equal(statusOf({ phase: 9, actual: ['01/12/2026', '02/12/2026'] }), 'Hoàn thành')
  assert.equal(statusOf({ phase: 9, actual: ['01/12/2026', null] }), 'Đang làm')
  assert.throws(() => statusOf({ phase: 42, actual: null }), /Không có giai đoạn 42/)
  assert.equal(phaseStatusOf([{ status: 'Hoàn thành' }, { status: 'Hoàn thành' }]), 'Hoàn thành')
  assert.equal(phaseStatusOf([{ status: 'Hoàn thành' }, { status: 'Kế hoạch' }]), 'Đang làm')
  assert.equal(phaseStatusOf([{ status: 'Đang làm' }, { status: 'Kế hoạch' }]), 'Đang làm')
  assert.equal(phaseStatusOf([{ status: 'Kế hoạch' }]), 'Kế hoạch')
})

test('CHANGES records the approved architecture change (kickoff stack → REST modular monolith) with reason and impact', async () => {
  const { CHANGES } = await import('./project.mjs')
  const cr = CHANGES.find((c) => c.id === 'CR-01')
  assert.ok(cr && /RPC, Redis, MQTT/.test(cr.change) && !/gRPC/.test(cr.change) && /modular monolith/.test(cr.change) && cr.reason && cr.impact)
  assert.equal(cr.date, WBS.find((r) => r.no === cr.wbs).end)
})

test('TECH_STACK is the as-built stack (Spring Boot, REST, PostgreSQL; no gRPC/Redis); the kickoff stack is kept for the minutes', () => {
  const built = JSON.stringify(TECH_STACK)
  for (const w of ['Spring Boot', 'REST', 'PostgreSQL', 'JWT', 'Flyway']) assert.ok(built.includes(w), w)
  for (const w of ['gRPC', 'Redis', 'WebSocket']) assert.ok(!built.includes(w), w)
  assert.ok(KICKOFF_TECH_STACK.some((t) => t.tech.includes('gRPC')), 'minutes keep what was decided on 20/11')
  assert.deepEqual(KICKOFF_TECH_STACK.map((t) => t.short), TECH_STACK.map((t) => t.short))
  for (const m of MEMBERS) assert.ok(!/gRPC|Redis/.test(m.duties), `${m.name} duties are as-built`)
})

test('WBS numbering is unique and phase-prefixed', () => {
  assert.equal(new Set(WBS.map((r) => r.no)).size, WBS.length)
  for (const r of WBS) assert.ok(r.no.startsWith(`${r.phase}.`), r.no)
})

test('each member owns >= 4 WBS rows; owners/reviewers are real members, never self-review', () => {
  for (const n of names) assert.ok(WBS.filter((r) => r.owner === n).length >= 4, n)
  for (const r of WBS) {
    assert.ok(names.includes(r.owner), `${r.no} owner ${r.owner}`)
    assert.ok(names.includes(r.reviewer), `${r.no} reviewer ${r.reviewer}`)
    assert.notEqual(r.owner, r.reviewer, r.no)
    assert.ok(r.task && r.detail, r.no)
  }
})

test('RISKS: >= 12 across 3 groups, scores 1–5, Tết and IoT/NFC risks present', () => {
  assert.ok(RISKS.length >= 12)
  for (const g of ['truyền thống', 'dự án', 'bất khả kháng']) assert.ok(RISKS.filter((r) => r.group === g).length >= 3, g)
  for (const r of RISKS) {
    assert.ok([1, 2, 3, 4, 5].includes(r.prob) && [1, 2, 3, 4, 5].includes(r.impact), r.id)
    assert.ok(names.includes(r.owner), r.id)
    assert.ok(r.desc && r.response, r.id)
  }
  assert.equal(new Set(RISKS.map((r) => r.id)).size, RISKS.length)
  assert.ok(RISKS.some((r) => /Tết/.test(r.desc)))
  assert.ok(RISKS.some((r) => /IoT|NFC/.test(r.desc)))
  assert.equal(riskLevel(25), 'Cao')
  assert.equal(riskLevel(15), 'Cao')
  assert.equal(riskLevel(8), 'Trung bình')
  assert.equal(riskLevel(4), 'Thấp')
})

test('ROLES has 6 and MODULES has 13, matching the app keys', () => {
  assert.equal(ROLES.length, 6)
  assert.deepEqual(ROLES.map((r) => r.key), ['admin', 'organizer', 'staff', 'attendee', 'sponsor', 'vendor'])
  assert.equal(MODULES.length, 13)
  assert.deepEqual(MODULES.map((m) => m.key), [
    'dashboard', 'events', 'program', 'attendees', 'tickets', 'checkin', 'staff', 'vendors', 'sponsors', 'budget', 'feedback', 'iot', 'analytics',
  ])
  for (const x of [...ROLES, ...MODULES]) assert.ok(x.label && x.description, x.key)
})

test('MEETINGS: meeting 1 (minutes exist), meetings 2 and 3 held before the report date; no later meeting', () => {
  assert.equal(MEETINGS.length, 3)
  assert.equal(MEETINGS[1].no, 2)
  assert.equal(MEETINGS[1].start, '29/11/2026')
  assert.equal(MEETINGS[2].no, 3)
  assert.equal(MEETINGS[2].start, '05/12/2026')
  assert.ok(parseDate(MEETINGS[2].end) < parseDate('10/12/2026'))
  assert.equal(MEETINGS[1].attendance, '6/6')
  assert.equal(MEETINGS[2].time, '20h00 – 21h30')
  assert.ok(parseDate(MEETINGS[1].end) < parseDate('10/12/2026'))
  assert.match(LATER_MEETINGS, /chưa có buổi nào thêm/)
  const m = MEETINGS[0]
  assert.equal(m.no, 1)
  assert.equal(m.date, '20/11/2026')
  assert.equal(m.time, '22h00 – 23h30')
  assert.equal(m.attendance, '4/6')
  assert.equal(m.participants, '[cần điền]')
  assert.match(m.form, /Google Meet/)
  assert.equal(m.assignments.length, 6)
})

test('DEMO and TECH_STACK exist', () => {
  assert.equal(DEMO.eventName, 'Vietnam Tech Summit 2026')
  assert.equal(DEMO.ticketCode, 'VTS-DEMO-01')
  assert.equal(DEMO.discountCode, 'TECH20')
  assert.ok(TECH_STACK.length >= 5)
})

test('content source contains no forbidden words', async () => {
  const mod = await import('./project.mjs')
  const blob = JSON.stringify(Object.fromEntries(Object.entries(mod).filter(([, v]) => typeof v !== 'function')))
  for (const w of FORBIDDEN) assert.ok(!blob.includes(w), `forbidden "${w}" in content`)
})

test('IoT/NFC hardware is procured in phase 6 before the IoT integration row; risks agree', () => {
  const buy = WBS.find((r) => /Đặt mua và nghiệm thu thiết bị IoT\/NFC/.test(r.task))
  assert.ok(buy, 'procurement row')
  assert.deepEqual([buy.phase, buy.owner, buy.reviewer, buy.start, buy.end], [6, 'Lý Minh Hoàng', 'Bùi Thị Thanh Bình', '11/12/2026', '28/12/2026'])
  const iot = WBS.find((r) => /Tích hợp IoT/.test(r.task))
  assert.ok(WBS.indexOf(buy) < WBS.indexOf(iot), 'procurement listed before integration')
  assert.ok(parseDate(iot.start) > parseDate(buy.end), 'integration starts after hardware is received')
  const r06 = RISKS.find((r) => r.id === 'R06')
  assert.match(r06.response, /Đặt hàng trước 15\/12\/2026, nhận trước 28\/12\/2026/)
  const r13 = RISKS.find((r) => r.id === 'R13')
  assert.ok(!/15\/01\/2027/.test(r13.response), 'R13 must not contradict R06')
  assert.match(r13.response, /28\/12\/2026/)
})

test('R09 cites the Personal Data Protection Law 2025', () => {
  assert.match(RISKS.find((r) => r.id === 'R09').desc, /Luật Bảo vệ dữ liệu cá nhân 2025 \(Luật số 91\/2025\/QH15, hiệu lực 01\/01\/2026\) và văn bản hướng dẫn/)
})

test('staffing: every member works in phase 6, PM monitors phases 6 and 7', () => {
  for (const n of names) assert.ok(WBS.some((r) => r.phase === 6 && r.owner === n), `${n} in phase 6`)
  for (const ph of [6, 7]) assert.ok(WBS.some((r) => r.phase === ph && r.owner === 'Bùi Thị Thanh Bình' && /Giám sát/.test(r.task)), `PM monitoring phase ${ph}`)
})

test('no member owns more than 2 overlapping WBS rows on any day (recorded actual dates when present, otherwise planned)', () => {
  for (const n of names) {
    const rows = WBS.filter((r) => r.owner === n).map((r) => [parseDate(r.actualStart ?? r.start).getTime(), parseDate(r.actualEnd ?? r.end).getTime(), r.no])
    for (const [s] of rows) {
      const active = rows.filter(([a, b]) => a <= s && s <= b)
      assert.ok(active.length <= 2, `${n} on ${new Date(s).toISOString().slice(0, 10)}: ${active.map((x) => x[2]).join(', ')}`)
    }
  }
})

test('work that applies the permission matrix starts after the matrix (3.5) is done', () => {
  const m = WBS.find((r) => r.no === '3.5')
  for (const r of WBS.filter((x) => x.no !== '3.5' && /ma trận/.test(x.detail))) {
    assert.ok(parseDate(r.start) > parseDate(m.end), r.no)
  }
})

test('STAKEHOLDERS cover the client, end users, the team and third-party providers (payment, IoT/NFC)', async () => {
  const { STAKEHOLDERS } = await import('./project.mjs')
  const names = STAKEHOLDERS.map((s) => s.name).join(' | ')
  for (const re of [/Ánh Dương/, /Người tham dự/, /Nhóm 10/, /IoT.NFC/, /cổng thanh toán/]) assert.match(names, re)
})

test('PROTOTYPE stats never exceed reality (static count of test files and it()/test() calls in the web app)', async () => {
  const { PROTOTYPE } = await import('./project.mjs')
  const fs = await import('node:fs')
  const path = await import('node:path')
  const { SCREENSHOTS_DIR, ROOT } = await import('../lib/paths.mjs')
  assert.equal(fs.readdirSync(SCREENSHOTS_DIR).filter((f) => f.endsWith('.png')).length, PROTOTYPE.screenshots)
  const files = fs.readdirSync(path.join(ROOT, PROTOTYPE.path, 'src'), { recursive: true }).filter((f) => /\.test\.tsx?$/.test(f))
  assert.ok(files.length >= PROTOTYPE.testFilesAtLeast, `${files.length} file test`)
  const calls = files.reduce((n, f) => n + (fs.readFileSync(path.join(ROOT, PROTOTYPE.path, 'src', f), 'utf8').match(/^\s*(it|test)(\.each\([^)]*\))?\(/gm) ?? []).length, 0)
  assert.ok(calls >= PROTOTYPE.testsAtLeast, `${calls} test`)
})

test('BACKEND stats match the Java sources (endpoints, packages, test classes, migrations) and never exceed the last test run', async () => {
  const { BACKEND, PROTOTYPE } = await import('./project.mjs')
  const fs = await import('node:fs')
  const path = await import('node:path')
  const { ROOT } = await import('../lib/paths.mjs')
  const api = path.join(ROOT, BACKEND.path)
  const main = path.join(api, 'src', 'main', 'java', 'vn', 'nhom10', 'smartevent')
  const javaFiles = (dir) => fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.java')).map((f) => path.join(dir, f))
  const endpoints = javaFiles(main).reduce((n, f) => n + (fs.readFileSync(f, 'utf8').match(/@(Get|Post|Put|Patch|Delete)Mapping\b/g) ?? []).length, 0)
  assert.equal(endpoints, BACKEND.endpoints, 'endpoint count')
  const packages = fs.readdirSync(main, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'common')
  assert.equal(packages.length, BACKEND.modules)
  const tests = javaFiles(path.join(api, 'src', 'test', 'java'))
  assert.equal(tests.filter((f) => f.endsWith('Test.java')).length, BACKEND.unitTestClasses)
  assert.equal(tests.filter((f) => f.endsWith('IT.java')).length, BACKEND.itTestClasses)
  assert.equal(fs.readdirSync(path.join(api, 'src', 'main', 'resources', 'db', 'migration')).filter((f) => /^V\d+__.*\.sql$/.test(f)).length, BACKEND.migrations)
  // Số test thật lấy từ báo cáo Surefire/Failsafe của lần `mvnw verify` gần nhất (target/ không commit nên có thể vắng).
  const reported = (dir) => {
    const d = path.join(api, 'target', dir)
    if (!fs.existsSync(d)) return null
    return fs.readdirSync(d).filter((f) => /^TEST-.*\.xml$/.test(f)).reduce((n, f) => n + Number(/<testsuite[^>]* tests="(\d+)"/.exec(fs.readFileSync(path.join(d, f), 'utf8'))?.[1] ?? 0), 0)
  }
  const unit = reported('surefire-reports')
  const it = reported('failsafe-reports')
  if (unit != null) assert.ok(unit >= BACKEND.unitTestsAtLeast, `${unit} unit test`)
  if (it != null) assert.ok(it >= BACKEND.itTestsAtLeast, `${it} integration test`)
  const contract = fs.readFileSync(path.join(ROOT, PROTOTYPE.path, 'src', 'api', 'contract', 'contract.test.ts'), 'utf8')
  assert.equal((contract.match(/^\s*it\(/gm) ?? []).length, PROTOTYPE.contractScenarios)
  assert.match(contract, /describe\.each\(targets\)/)
})

test('KPI thresholds agree with OBJECTIVES, WBS 7.4 and the prototype IoT rules', async () => {
  const { KPI, OBJECTIVES } = await import('./project.mjs')
  const fs = await import('node:fs')
  const path = await import('node:path')
  const { ROOT } = await import('../lib/paths.mjs')
  assert.ok(OBJECTIVES.some((o) => o.includes(`dưới ${KPI.checkinSeconds} giây`)))
  assert.match(WBS.find((r) => r.no === '7.4').detail, new RegExp(`${KPI.uatGuests} khách`))
  const iot = fs.readFileSync(path.join(ROOT, '2.San_pham', 'smart-event-web', 'src', 'lib', 'domain', 'iot.ts'), 'utf8')
  assert.ok(iot.includes(`pct >= ${KPI.overloadPct} ? 'over'`))
  assert.ok(iot.includes(`pct >= ${KPI.busyPct} ? 'busy'`))
})

test('R02 scope freeze date comes from WBS 2.5', () => {
  assert.ok(RISKS.find((r) => r.id === 'R02').response.includes(WBS.find((r) => r.no === '2.5').end))
})

test('slide short labels: DEMO.shortSteps, TECH_STACK chips, top-5 risks have short texts', async () => {
  const { topRisks } = await import('./project.mjs')
  assert.equal(DEMO.shortSteps.length, DEMO.steps.length)
  for (const s of DEMO.shortSteps) assert.ok(s.length <= 60, s)
  for (const t of TECH_STACK) {
    assert.ok(t.short && t.short.length <= 16, t.layer)
    assert.ok(t.chip && t.chip.length <= 30, t.layer)
  }
  const top = topRisks(5)
  assert.deepEqual(top.map((r) => r.id), ['R02', 'R06', 'R08', 'R13', 'R01'])
  for (let i = 1; i < top.length; i++) assert.ok(top[i - 1].prob * top[i - 1].impact >= top[i].prob * top[i].impact)
  for (const r of top) {
    assert.ok(r.short && r.short.length <= 45, r.id)
    assert.ok(r.responseShort && r.responseShort.length <= 80, r.id)
  }
})
