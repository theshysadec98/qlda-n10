// Giá trị thu được (EVM) tại ngày báo cáo, tính hoàn toàn từ dự toán (BUDGET), WBS và giờ tăng ca ước tính (OVERTIME).
// Giả định (được nêu lại trong báo cáo, mục 4.3):
//  1. Đường cơ sở nhân công trải đều theo tuần, đúng cách lập dự toán (đơn giá tuần × 14 tuần)
//     → PV nhân công = Σ đơn giá tuần × số tuần trọn vẹn đã qua.
//  2. Chi phí ngoài nhân công đã lên lịch đến ngày báo cáo chỉ gồm các khoản trong NON_LABOUR_TO_DATE
//     (cloud, thiết bị, đào tạo bắt đầu từ giai đoạn 6 trở đi).
//  3. EV theo quy tắc 0/100 trên hạng mục WBS, hai phần:
//     a. hạng mục đã đến hạn (ngày kết thúc kế hoạch ≤ ngày báo cáo): PV × (đến hạn đã hoàn thành / đến hạn);
//     b. hạng mục chưa đến hạn nhưng đã hoàn thành sớm (tiến độ thực tế ghi nhận có ngày kết thúc ≤ ngày báo cáo): mỗi hạng mục
//        được ghi nhận ngân sách kế hoạch của nó = (nhân công tuần × số ngày của giai đoạn / 7) / số hạng mục của giai đoạn.
//        Hạng mục đang làm chưa được ghi nhận giá trị (0/100).
//  4. AC = nhân công thực trả: lương tuần cả nhóm như kế hoạch + giờ tăng ca ƯỚC TÍNH của thành viên làm sớm backend
//     (OVERTIME, đơn giá giờ = đơn giá tuần / 40, hệ số 150%) + chi ngoài nhân công thực tế.
//  5. Nhân công trả theo tuần đến hết dự án nên làm sớm không làm giảm chi phí còn lại: ETC lập lại từ dưới lên
//     = phần dự toán chưa đến lịch chi (BAC − PV), EAC = AC + ETC; phần vượt (VAC < 0) bằng tiền tăng ca, lấy từ dự phòng.
import { PROJECT } from './team.mjs'
import { PHASES, WBS, DONE } from './plan.mjs'
import { BUDGET, budgetTotal, budgetContingency } from './budget.mjs'
import { parseDate } from '../lib/format.mjs'

/** Khoản ngoài nhân công đến ngày báo cáo: số lượng theo kế hoạch và thực tế. */
export const NON_LABOUR_TO_DATE = [
  { item: /Công cụ quản lý công việc/, planned: 1, actual: 1, note: 'tháng đầu, dùng từ tuần 1' },
  { item: /Khảo sát, đi lại/, planned: 2, actual: 2, note: 'hai buổi làm việc với khách hàng ở giai đoạn 2' },
]

/**
 * Giờ tăng ca ƯỚC TÍNH theo khối lượng hạng mục làm sớm (23/11–10/12/2026) của các thành viên làm sớm backend và kết nối
 * frontend; không phải bảng chấm công thực tế, nhóm cần đối chiếu và thay số nếu khác.
 */
export const OVERTIME = {
  hoursPerWeek: 40,
  rate: 1.5,
  entries: [
    { member: 'Lý Minh Hoàng', hours: 40, note: 'nền tảng backend, bảo mật, check-in' },
    { member: 'Hà Văn Nhân', hours: 40, note: 'cơ sở dữ liệu, phân hệ nghiệp vụ' },
    { member: 'Lương Duy Đạt', hours: 24, note: 'client HTTP, kết nối frontend' },
    { member: 'Nguyễn Xuân Tiến', hours: 24, note: 'test tự động API, contract test' },
  ],
}

const lineOf = (re) => BUDGET.lines.find((l) => re.test(l.item)) ?? (() => { throw new Error(`Không có dòng dự toán ${re}`) })()
const labourOf = (name) => BUDGET.lines.find((l) => l.group === 'Nhân công' && l.item.endsWith(name)) ?? (() => { throw new Error(`Không có đơn giá của ${name}`) })()
const DAY = 86400000

/** Nhân công kế hoạch một tuần của cả nhóm. */
export const weeklyLabour = () => BUDGET.lines.filter((l) => l.group === 'Nhân công').reduce((s, l) => s + l.unitPrice, 0)

/** Tiền tăng ca của một dòng OVERTIME và tổng tiền tăng ca. */
export const overtimeCost = (e) => (labourOf(e.member).unitPrice / OVERTIME.hoursPerWeek) * OVERTIME.rate * e.hours
export const overtimeTotal = () => OVERTIME.entries.reduce((s, e) => s + overtimeCost(e), 0)

/** Ngân sách kế hoạch của một hạng mục WBS (giả định 3b): nhân công của giai đoạn chia đều cho các hạng mục của giai đoạn. */
export function rowBudget(row) {
  const p = PHASES.find((x) => x.no === row.phase)
  const days = Math.round((parseDate(p.end) - parseDate(p.start)) / DAY) + 1
  return (weeklyLabour() * days) / 7 / WBS.filter((r) => r.phase === row.phase).length
}

/** Chỉ số EVM tại ngày `date` (mặc định ngày báo cáo). Tăng ca chỉ tính vào AC từ ngày báo cáo trở đi. */
export function evm(date = PROJECT.reportDate) {
  const at = parseDate(date)
  const days = Math.round((at - parseDate(PROJECT.start)) / DAY) + 1
  const weeks = Math.floor(days / 7)
  const weekly = weeklyLabour()
  const nonLabour = (k) => NON_LABOUR_TO_DATE.reduce((s, x) => s + lineOf(x.item).unitPrice * x[k], 0)
  const due = WBS.filter((r) => parseDate(r.end) <= at)
  const doneDue = due.filter((r) => r.status === DONE)
  const early = WBS.filter((r) => parseDate(r.end) > at && r.status === DONE && r.actualEnd && parseDate(r.actualEnd) <= at)
  const BAC = budgetTotal()
  const PV = weekly * weeks + nonLabour('planned')
  const EVdue = due.length ? (PV * doneDue.length) / due.length : 0
  const EVearly = early.reduce((s, r) => s + rowBudget(r), 0)
  const EV = EVdue + EVearly
  const overtime = at >= parseDate(PROJECT.reportDate) ? overtimeTotal() : 0
  const AC = weekly * weeks + overtime + nonLabour('actual')
  const SPI = PV ? EV / PV : 0
  const CPI = AC ? EV / AC : 0
  const ETC = BAC - PV
  const EAC = AC + ETC
  return {
    date, weeks, weeklyLabour: weekly, dueItems: due.length, doneItems: doneDue.length, earlyItems: early.length, EVdue, EVearly, overtime,
    BAC, PV, EV, AC, SV: EV - PV, CV: EV - AC, SPI, CPI, ETC, EAC, VAC: BAC - EAC, contingencyLeft: budgetContingency() + (BAC - EAC),
  }
}
