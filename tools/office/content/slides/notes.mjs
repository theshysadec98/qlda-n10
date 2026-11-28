// Ghi chú người thuyết trình cho 12 slide (2–4 câu mỗi slide), số liệu lấy từ content/.
import { PROJECT, MEMBERS, MODULES, ROLES, WBS, PHASES, BUDGET, KPI, DEMO, RISKS, PROTOTYPE, BACKEND, budgetTotal, budgetByGroup, evm, topRisks } from '../project.mjs'
import { formatVnd } from '../../lib/format.mjs'
import { REAL_PHASES, DONE_PHASES, EARLY_ROWS, IN_PROGRESS_ROWS, byNo } from '../report/data.mjs'
import { millions, dec } from './kit.mjs'
import { doneWbs } from './s-result.mjs'

const byRole = (role) => MEMBERS.find((m) => m.role === role)?.name ?? (() => { throw new Error(`Không có vai trò ${role}`) })()
const phase = (no) => PHASES.find((p) => p.no === no)

/** Mảng 12 phần tử; mỗi phần tử là danh sách câu ghi chú của slide tương ứng (theo thứ tự trình chiếu). */
export function speakerNotes() {
  const total = budgetTotal()
  const groups = budgetByGroup()
  const labour = groups.find((g) => g.group === 'Nhân công')
  const nonLabourMax = groups.filter((g) => g !== labour).sort((a, b) => b.amount - a.amount)[0]
  const e = evm()
  const tet = PHASES.find((p) => p.no == null)
  const top = topRisks(5)
  return [
    [
      `Kính chào thầy cô và các bạn, ${PROJECT.team} xin trình bày dự án ${PROJECT.name}, xây dựng cho ${PROJECT.client}.`,
      `Dự án kéo dài ${PROJECT.durationWeeks} tuần, từ ${PROJECT.start} đến ${PROJECT.end}; nội dung hôm nay là kết quả tại ngày ${PROJECT.reportDate}.`,
    ],
    [
      `Đội dự án gồm ${MEMBERS.length} thành viên làm toàn thời gian trong suốt dự án.`,
      `${byRole('PM')} là PM, đầu mối với khách hàng; ${byRole('Tech Lead / Backend Engineer')} là Tech Lead, phụ trách kiến trúc, bảo mật và check-in.`,
      'Các thành viên còn lại phụ trách phân tích và thiết kế giao diện, frontend, cơ sở dữ liệu và kiểm thử.',
    ],
    [
      `Công việc được phân rã thành ${WBS.length} hạng mục WBS, mỗi hạng mục có một người thực hiện và một người review khác nhau.`,
      'Thanh đậm là số hạng mục mỗi người thực hiện, thanh nhạt là số hạng mục người đó review.',
      'Ngày bắt đầu, ngày review và ngày hoàn thành của từng hạng mục nằm trong file Excel nộp kèm.',
    ],
    [
      'SmartEvent số hoá trọn vòng đời một sự kiện: lập kế hoạch, bán vé, check-in QR/NFC, ngân sách và đánh giá sau sự kiện.',
      `Phạm vi gồm ${MODULES.length} phân hệ nghiệp vụ cộng phân hệ Quản trị, phục vụ ${ROLES.length} vai trò; mỗi vai trò chỉ thấy các phân hệ được cấp quyền.`,
      `Mục tiêu đo được: check-in dưới ${KPI.checkinSeconds} giây mỗi khách và cảnh báo khi một khu đạt ${KPI.overloadPct}% sức chứa.`,
    ],
    [
      `Dự án chia ${REAL_PHASES.length} giai đoạn; ${DONE_PHASES.length} giai đoạn đầu đã hoàn thành đúng hạn tính đến ${PROJECT.reportDate}, là vạch đỏ trên hình.`,
      `Giai đoạn 6 theo kế hoạch bắt đầu ${phase(6).start}, nhưng đã bắt đầu sớm sau khi thiết kế được duyệt: ${EARLY_ROWS.length} hạng mục xong, ${IN_PROGRESS_ROWS.length} đang làm (thanh xanh lá); kiểm thử và UAT từ ${phase(7).start} đến ${phase(7).end}.`,
      `Nhóm hoàn tất triển khai trước kỳ nghỉ Tết (${tet.start} – ${tet.end}) và xếp đào tạo ngay sau Tết.`,
    ],
    [
      `Tổng dự toán là ${formatVnd(total)}, đã gồm ${BUDGET.contingencyPct}% dự phòng; nhân công chiếm ${Math.round((100 * labour.amount) / total)}%.`,
      `Khoản ngoài nhân công lớn nhất là ${nonLabourMax.group.charAt(0).toLowerCase()}${nonLabourMax.group.slice(1)} với ${millions(nonLabourMax.amount)}.`,
      `Theo EVM tại ngày ${e.date}, SPI bằng ${dec(e.SPI)} nhờ làm sớm backend; CPI bằng ${dec(e.CPI)} sau khi tính ${millions(e.overtime)} tiền tăng ca, phần vượt này lấy từ khoản dự phòng.`,
    ],
    [
      'Ma trận RACI được suy ra trực tiếp từ WBS: R thực hiện, A giải trình, C review, I được thông báo.',
      `${byRole('PM')} giữ vai trò A ở mọi giai đoạn vì là người chịu trách nhiệm trước khách hàng.`,
      'Mỗi vai trò có một người dự phòng nên tiến độ không phụ thuộc vào một cá nhân.',
    ],
    [
      `Đây là kiến trúc đã xây dựng: Web SPA React gọi REST tới một ứng dụng ${BACKEND.stack} dạng modular monolith, ${BACKEND.modules} phân hệ, ${BACKEND.endpoints} endpoint, dữ liệu ở PostgreSQL.`,
      'Mọi yêu cầu qua JWT và cùng ma trận phân quyền với frontend; màn IoT làm mới bằng polling 3 giây; AI, NFC, IoT và thanh toán vẫn là mô phỏng.',
      'Dòng xám là hướng mở rộng chưa làm: gateway MQTT cho thiết bị thật, WebSocket, Redis và AI thật; hàng chip phía dưới là công nghệ chính của từng lớp.',
    ],
    [
      `Kịch bản demo chạy trên sự kiện "${DEMO.eventName}" qua ${DEMO.shortSteps.length} bước và đi qua đủ các vai trò.`,
      `Điểm nhấn là bước 3: quét vé ${DEMO.ticketCode} báo hợp lệ, quét lại thì hệ thống chặn vì vé đã check-in.`,
      'Ngay sau đó bản đồ IoT cập nhật mật độ từng khu và cảnh báo khi khu vực quá tải.',
    ],
    [
      `Sổ đăng ký có ${RISKS.length} rủi ro; slide này là ${top.length} rủi ro điểm cao nhất.`,
      `Cao nhất là phạm vi phình to: nhóm chốt phạm vi bằng SRS ngày ${byNo('2.5').end} và kiểm soát thay đổi qua phiếu yêu cầu.`,
      'Với thiết bị IoT/NFC, hệ thống luôn chạy được bằng QR nên việc giao thiết bị chậm không chặn sự kiện.',
    ],
    [
      `Tại ngày ${PROJECT.reportDate}, nhóm đã hoàn thành ${DONE_PHASES.length}/${REAL_PHASES.length} giai đoạn và ${doneWbs()}/${WBS.length} hạng mục WBS, trong đó ${EARLY_ROWS.length} hạng mục giai đoạn 6 làm sớm, thêm ${IN_PROGRESS_ROWS.length} hạng mục đang làm.`,
      `Frontend đủ ${MODULES.length} phân hệ và ${ROLES.length} vai trò chạy được trên backend thật với ${BACKEND.endpoints} endpoint; hơn ${PROTOTYPE.testsAtLeast} test frontend, hơn ${BACKEND.unitTestsAtLeast + BACKEND.itTestsAtLeast} test backend và contract test ${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets}/${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets} đều đạt.`,
      `AI, IoT, NFC và thanh toán vẫn là mô phỏng; phần còn lại là thiết bị và AI thật, kiểm thử, triển khai, đào tạo và nghiệm thu, dự kiến đóng dự án ngày ${PROJECT.end}.`,
    ],
    [
      'Hồ sơ nộp gồm báo cáo, slide, bảng phân công, biên bản họp và mã nguồn frontend, backend; tất cả dùng chung một nguồn số liệu nên khớp nhau.',
      `Có thể chạy riêng frontend với dữ liệu mô phỏng hoặc chạy cả hệ thống với PostgreSQL và backend theo README; trang đăng nhập có ${ROLES.length} thẻ vai trò để vào thẳng ứng dụng.`,
      'Nhóm xin cảm ơn thầy cô và các bạn đã lắng nghe, rất mong nhận được câu hỏi và góp ý.',
    ],
  ]
}
