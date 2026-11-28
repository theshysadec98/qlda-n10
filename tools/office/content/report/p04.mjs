// PHẦN IV: Quản lý chi phí dự án — tổng dự toán theo nhóm, chi tiết từng dòng, dự phòng, cách kiểm soát chi phí.
import { PROJECT, BUDGET, lineAmount, budgetSubtotal, budgetTotal, budgetContingency, budgetByGroup, evm, NON_LABOUR_TO_DATE } from '../project.mjs'
import { rowBudget, overtimeCost, OVERTIME } from '../evm.mjs'
import { EARLY_ROWS, IN_PROGRESS_ROWS, wbsInPhase } from './data.mjs'
import { formatVnd } from '../../lib/format.mjs'

const num = (n) => formatVnd(n).replace(' ₫', '')
const pct = (a, b) => `${((a * 100) / b).toFixed(1).replace('.', ',')}%`

export default function partIV(ctx) {
  const total = budgetTotal()
  const sub = budgetSubtotal()
  const groups = budgetByGroup()
  const labor = BUDGET.lines.filter((l) => l.group === 'Nhân công')
  const out = []

  out.push(ctx.h1('PHẦN IV: QUẢN LÝ CHI PHÍ DỰ ÁN'))
  out.push(ctx.h2('4.1. Lập tổng dự toán cho dự án'))
  out.push(ctx.para(
    'Dự toán được lập theo phương pháp từ dưới lên (bottom-up): mỗi dòng chi phí gắn với một nguồn lực cụ thể trong WBS, có đơn vị tính, khối lượng và đơn giá. ' +
      `Chi phí nhân công tính theo tuần cho ${labor.length} thành viên trong ${labor[0].qty} tuần, đơn giá đã gồm bảo hiểm và phụ cấp theo mặt bằng thị trường phần mềm ` +
      'doanh nghiệp vừa và nhỏ tại Việt Nam. Hạ tầng cloud được thuê từ giai đoạn lập trình đến hết tháng bảo hành sau nghiệm thu; thiết bị IoT/NFC tính theo số cổng ' +
      `và khu vực của một địa điểm cỡ trung. Khoản dự phòng ${BUDGET.contingencyPct}% dùng cho rủi ro đã nhận diện ở Phần VIII (thiết bị giao chậm, thay đổi giá API, phát sinh yêu cầu).`,
  ))
  out.push(ctx.para(`Tổng dự toán của dự án là **${formatVnd(total)}**, phân bổ theo nhóm chi phí như Bảng ${ctx.nt()}.`, { keepNext: true }))
  out.push(ctx.table('Tổng hợp dự toán theo nhóm chi phí (đơn vị: VND)', [
    ['STT', 'Nhóm chi phí', 'Thành tiền', 'Tỷ trọng'],
    ...groups.map((g, i) => [{ text: String(i + 1), align: 'center' }, g.group, { text: num(g.amount), align: 'right' }, { text: pct(g.amount, total), align: 'right' }]),
    ['', { text: 'Cộng chi phí trực tiếp', bold: true }, { text: num(sub), align: 'right', bold: true }, { text: pct(sub, total), align: 'right' }],
    ['', `Dự phòng (${BUDGET.contingencyPct}%)`, { text: num(budgetContingency()), align: 'right' }, { text: pct(budgetContingency(), total), align: 'right' }],
    [{ text: 'TỔNG DỰ TOÁN', bold: true, span: 2, align: 'center' }, { text: formatVnd(total), align: 'right', bold: true }, { text: '100%', align: 'right', bold: true }],
  ], { widths: [1.2, 8.0, 4.2, 2.6], size: 11, shadeRows: { [groups.length + 3]: 'FFF2CC' } }))
  out.push(ctx.para(
    `Nhân công chiếm tỷ trọng lớn nhất (${pct(groups.find((g) => g.group === 'Nhân công').amount, total)}), phù hợp với đặc thù dự án phần mềm. ` +
      `Thiết bị IoT/NFC là khoản đầu tư phần cứng một lần (${pct(groups.find((g) => g.group === 'Thiết bị IoT/NFC').amount, total)}), sau dự án được bàn giao cho khách hàng ` +
      'để dùng lại cho các sự kiện tiếp theo.',
  ))

  out.push(ctx.h2('4.2. Chi tiết dự toán cho dự án'))
  out.push(ctx.para(`Bảng ${ctx.nt()} liệt kê toàn bộ ${BUDGET.lines.length} dòng chi phí; thành tiền = khối lượng × đơn giá.`, { keepNext: true }))
  const rows = [['STT', 'Hạng mục chi phí', 'ĐVT', 'SL', 'Đơn giá', 'Thành tiền']]
  const shade = {}
  let n = 0
  for (const g of groups) {
    shade[rows.length] = 'F2F2F2'
    rows.push([{ text: g.group.toUpperCase(), bold: true, span: 5 }, { text: num(g.amount), align: 'right', bold: true }])
    for (const l of BUDGET.lines.filter((x) => x.group === g.group)) {
      rows.push([{ text: String(++n), align: 'center' }, l.item, { text: l.unit, align: 'center' }, { text: num(l.qty), align: 'right' }, { text: num(l.unitPrice), align: 'right' }, { text: num(lineAmount(l)), align: 'right' }])
    }
  }
  rows.push([{ text: 'Cộng chi phí trực tiếp', bold: true, span: 5 }, { text: num(sub), align: 'right', bold: true }])
  rows.push([{ text: `Dự phòng ${BUDGET.contingencyPct}% (làm tròn đến nghìn đồng)`, span: 5 }, { text: num(budgetContingency()), align: 'right' }])
  shade[rows.length] = 'FFF2CC'
  rows.push([{ text: 'TỔNG DỰ TOÁN', bold: true, span: 5, align: 'center' }, { text: formatVnd(total), align: 'right', bold: true }])
  out.push(ctx.table('Chi tiết dự toán chi phí dự án (đơn vị: VND)', rows, { widths: [1.0, 7.2, 1.7, 1.3, 2.2, 2.6], size: 10, shadeRows: shade }))

  const e = evm()
  const ratio = (x) => x.toFixed(2).replace('.', ',')
  const early = EARLY_ROWS.filter((r) => r.phase === 6)
  out.push(ctx.h2('4.3. Kiểm soát chi phí'))
  out.push(ctx.para(
    'Dự toán trên là đường cơ sở chi phí (cost baseline) của dự án. PM theo dõi chi phí hằng tuần theo phương pháp giá trị thu được (EVM). ' +
      `Bảng ${ctx.nt()} là kết quả tại ngày ${PROJECT.reportDate} (sau ${e.weeks} tuần), tính theo các giả định sau:`,
    { keepNext: true },
  ))
  out.push(ctx.bullets([
    `PV: chi phí nhân công trải đều theo tuần đúng như cách lập dự toán (${e.weeks} × ${formatVnd(e.weeklyLabour)}), cộng các khoản ngoài nhân công đã lên lịch đến ngày báo cáo: ` +
      NON_LABOUR_TO_DATE.map((x) => `${BUDGET.lines.find((l) => x.item.test(l.item)).item.charAt(0).toLowerCase()}${BUDGET.lines.find((l) => x.item.test(l.item)).item.slice(1)} × ${x.planned} (${x.note})`).join('; ') + '.',
    `EV: quy tắc 0/100 theo hạng mục WBS, gồm hai phần. (1) Hạng mục đã đến hạn: PV × ${e.doneItems}/${e.dueItems} = ${formatVnd(e.EVdue)}. ` +
      `(2) ${e.earlyItems} hạng mục giai đoạn 6 chưa đến hạn nhưng đã hoàn thành (${early.map((r) => r.no).join(', ')}): mỗi hạng mục được ghi nhận ngân sách kế hoạch của nó, ` +
      `bằng nhân công của giai đoạn 6 (số ngày giai đoạn / 7 × ${formatVnd(e.weeklyLabour)}) chia đều cho ${wbsInPhase(6).length} hạng mục, tức ${formatVnd(early.length ? rowBudget(early[0]) : 0)} mỗi hạng mục, cộng ${formatVnd(e.EVearly)}. ` +
      `${IN_PROGRESS_ROWS.length} hạng mục đang làm (${IN_PROGRESS_ROWS.map((r) => r.no).join(', ')}) chưa được tính giá trị.`,
    `AC: lương tuần của cả nhóm như kế hoạch, cộng **tiền tăng ca** của các thành viên làm sớm backend; số giờ là **ước tính theo khối lượng hạng mục làm sớm, nhóm cần đối chiếu bảng chấm công** (đơn giá giờ = đơn giá tuần / ${OVERTIME.hoursPerWeek}, ` +
      `hệ số ${Math.round(OVERTIME.rate * 100)}%): ` + OVERTIME.entries.map((o) => `${o.member} ${o.hours} giờ (${formatVnd(overtimeCost(o))})`).join('; ') +
      `, tổng ${formatVnd(e.overtime)}; cộng chi phí ngoài nhân công thực tế (chưa mua thiết bị, chưa thuê cloud).`,
    'EAC: nhân công trả theo tuần đến hết dự án nên làm sớm không làm giảm chi phí còn lại; ETC được lập lại từ dưới lên bằng phần dự toán chưa đến lịch chi (BAC − PV), EAC = AC + ETC.',
  ], { keepNext: true }))
  out.push(ctx.table(`Chỉ số giá trị thu được (EVM) tại ngày ${PROJECT.reportDate}`, [
    ['Chỉ số', 'Ý nghĩa', 'Giá trị'],
    ['BAC', 'Tổng dự toán (ngân sách khi hoàn thành)', { text: formatVnd(e.BAC), align: 'right' }],
    ['PV', 'Giá trị kế hoạch đến ngày báo cáo', { text: formatVnd(e.PV), align: 'right' }],
    ['EV', 'Giá trị thu được của công việc đã hoàn thành (đến hạn + làm sớm)', { text: formatVnd(e.EV), align: 'right' }],
    ['AC', `Chi phí thực tế (gồm tăng ca ${formatVnd(e.overtime)})`, { text: formatVnd(e.AC), align: 'right' }],
    ['SV = EV − PV', 'Chênh lệch tiến độ', { text: formatVnd(e.SV), align: 'right' }],
    ['CV = EV − AC', 'Chênh lệch chi phí', { text: formatVnd(e.CV), align: 'right' }],
    ['SPI = EV / PV', 'Chỉ số hiệu suất tiến độ', { text: ratio(e.SPI), align: 'right' }],
    ['CPI = EV / AC', 'Chỉ số hiệu suất chi phí', { text: ratio(e.CPI), align: 'right' }],
    ['ETC = BAC − PV', 'Chi phí còn lại theo lịch (lập lại từ dưới lên)', { text: formatVnd(e.ETC), align: 'right' }],
    ['EAC = AC + ETC', 'Dự báo tổng chi phí khi hoàn thành', { text: formatVnd(e.EAC), align: 'right' }],
    ['VAC = BAC − EAC', 'Chênh lệch dự báo so với tổng dự toán', { text: formatVnd(e.VAC), align: 'right' }],
  ], { widths: [3.6, 8.4, 4.0], size: 10.5 }))
  out.push(ctx.para(
    `SPI = ${ratio(e.SPI)}: dự án **vượt tiến độ**, vì toàn bộ hạng mục đến hạn đã xong, ${e.earlyItems} hạng mục của giai đoạn 6 đã hoàn thành và ${IN_PROGRESS_ROWS.length} hạng mục đang làm trước kế hoạch. ` +
      `CPI = ${ratio(e.CPI)}: khối lượng làm sớm cần ${formatVnd(e.overtime)} tiền tăng ca nhưng vẫn rẻ hơn ngân sách kế hoạch của nó. Nhóm không dùng EAC = BAC / CPI ` +
      `(sẽ cho dự báo thấp không thực tế là ${formatVnd(e.BAC / e.CPI)}) vì nhân công trả theo tuần đến hết dự án. Với ETC lập lại theo lịch, EAC = ${formatVnd(e.EAC)}, ` +
      `VAC = ${formatVnd(e.VAC)}: phần vượt đúng bằng tiền tăng ca và được bù từ khoản dự phòng (${formatVnd(budgetContingency())}, còn lại ${formatVnd(e.contingencyLeft)}). ` +
      'Thời gian đệm tạo ra được dành cho các hạng mục rủi ro cao còn lại (tích hợp thiết bị IoT/NFC thật, AI thật, kiểm thử tải); không duyệt thêm tăng ca nếu không có phiếu đề xuất. Quy định kiểm soát chi phí ở mục 7.3.',
  ))
  return out.join('')
}
