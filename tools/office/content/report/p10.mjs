// PHẦN X: Kết quả đạt được tại ngày báo cáo, phần việc còn lại, bài học kinh nghiệm và ý tưởng mở rộng.
import { PROJECT, WBS, MODULES, ROLES, PROTOTYPE, BACKEND, RISKS, budgetTotal, DEMO, evm } from '../project.mjs'
import { formatVnd, parseDate } from '../../lib/format.mjs'
import { DONE_PHASES, PLANNED_PHASES, DONE_ROWS, EARLY_ROWS, IN_PROGRESS_ROWS, PLANNED_ROWS, lowerFirst } from './data.mjs'

export default function partX(ctx) {
  const doneCount = DONE_ROWS.length
  const spi = evm().SPI.toFixed(2).replace('.', ',')
  const out = []
  out.push(ctx.h1('PHẦN X: KẾT QUẢ ĐẠT ĐƯỢC'))
  out.push(ctx.h2(`10.1. Kết quả đã đạt được tại ngày ${PROJECT.reportDate}`))
  out.push(ctx.para(
    `Sau ${Math.round((parseDate(PROJECT.reportDate) - parseDate(PROJECT.start)) / 6048e5)} tuần thực hiện, dự án đã hoàn thành ${DONE_PHASES.length} giai đoạn đầu đúng tiến độ và làm sớm giai đoạn 6 (${EARLY_ROWS.length} hạng mục xong, ${IN_PROGRESS_ROWS.length} đang làm) ` +
      `(tổng ${doneCount}/${WBS.length} hạng mục WBS, SPI = ${spi}). Các kết quả cụ thể:`,
    { keepNext: true },
  ))
  out.push(ctx.bullets([
    `**Quản lý dự án:** kế hoạch tổng thể ${PROJECT.durationWeeks} tuần, WBS ${WBS.length} hạng mục có người thực hiện và người review, tổng dự toán ${formatVnd(budgetTotal())}, ` +
      `sổ đăng ký ${RISKS.length} rủi ro, ma trận RACI, nhật ký thi công và giám sát.`,
    `**Yêu cầu và phân tích:** tài liệu khảo sát, SRS được khách hàng xác nhận, biểu đồ use case cho ${ROLES.length} vai trò, đặc tả 6 use case chính, ma trận phân quyền.`,
    '**Thiết kế:** kiến trúc modular monolith (REST API, PostgreSQL, JWT) kèm hướng mở rộng, ERD ba nhóm, biểu đồ tuần tự check-in, mô hình triển khai, wireframe và UI kit.',
    `**Frontend chạy được:** đủ ${MODULES.length} phân hệ và phân hệ Quản trị, ${ROLES.length} vai trò, kịch bản demo 6 bước trên sự kiện "${DEMO.eventName}"; ` +
      `hơn ${PROTOTYPE.testsAtLeast} test tự động đều đạt.`,
    `**Backend thật:** ${BACKEND.stack}, ${BACKEND.modules} phân hệ, ${BACKEND.endpoints} endpoint REST, PostgreSQL + Flyway, JWT và phân quyền phía máy chủ, khoá dòng cho các chỗ tranh chấp; ` +
      `hơn ${BACKEND.unitTestsAtLeast} unit test và hơn ${BACKEND.itTestsAtLeast} integration test đều đạt. Frontend chạy được trên backend: contract test ` +
      `${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets}/${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets} và kịch bản demo 6 bước đều đạt. AI, IoT, NFC và thanh toán vẫn là mô phỏng và gắn nhãn rõ ràng.`,
    '**Hồ sơ nộp:** báo cáo, slide, bảng phân công (WBS), biên bản họp lần 1 thống nhất số liệu với nhau và với prototype.',
  ]))
  out.push(ctx.para(
    '**Phần việc còn lại** (theo kế hoạch): hoàn tất các hạng mục đang làm (' + IN_PROGRESS_ROWS.map((r) => `${r.no} ${lowerFirst(r.task)}`).join('; ') + '); các hạng mục còn lại của giai đoạn 6 (' + PLANNED_ROWS.filter((r) => r.phase === 6 && r.status === 'Kế hoạch').map((r) => `${r.no} ${lowerFirst(r.task)}`).join('; ') + '); ' +
      PLANNED_PHASES.map((p) => `${lowerFirst(p.name)} (${p.start} – ${p.end})`).join('; ') +
      `. Dự án dự kiến đóng ngày ${PROJECT.end}. Tại ngày báo cáo chưa tích hợp thiết bị IoT/NFC thật, AI thật và cổng thanh toán; chưa kiểm thử tải và bảo mật, chưa triển khai lên cloud, chưa UAT và chưa nghiệm thu với khách hàng.`,
  ))
  out.push(ctx.h2('10.2. Bài học kinh nghiệm'))
  out.push(ctx.bullets([
    'Chốt phạm vi sớm và ghi rõ "ngoài phạm vi" giúp nhóm tránh phình yêu cầu khi các giai đoạn gối đầu.',
    'Có prototype bấm được từ tuần thứ hai giúp khách hàng góp ý trên sản phẩm thật thay vì trên tài liệu.',
    'Một nguồn số liệu duy nhất cho mọi hồ sơ (thành viên, mốc, ngân sách) loại bỏ mâu thuẫn giữa báo cáo, slide và bảng phân công.',
    'Cố định interface API từ sớm và chạy cùng một bộ contract test trên bản mô phỏng và backend giúp làm backend song song mà không phải sửa giao diện; làm sớm phần backend tạo thời gian đệm cho tích hợp thiết bị và AI thật.',
    'Họp trực tuyến buổi tối dễ vắng thành viên; cần lịch họp cố định và biên bản gửi trong 24 giờ.',
  ]))
  out.push(ctx.h2('10.3. Ý tưởng mở rộng tiếp theo để phát triển dự án'))
  out.push(ctx.para('Sau khi hệ thống đi vào vận hành, nhóm đề xuất các hướng phát triển theo thứ tự ưu tiên:', { keepNext: true }))
  out.push(ctx.bullets([
    '**Ứng dụng di động cho người tham dự và nhân sự:** nhận vé, lịch cá nhân, thông báo đẩy; check-in ngoại tuyến hoàn toàn trên máy tính bảng và đọc NFC trực tiếp từ điện thoại.',
    '**AI thật dựa trên mô hình ngôn ngữ lớn (LLM):** trợ lý hỏi đáp trên dữ liệu sự kiện, tóm tắt phản hồi theo chủ đề và cảm xúc, dự báo lượng khách học từ dữ liệu các sự kiện trước.',
    '**Nhận diện khuôn mặt tại cổng** cho khách VIP và sự kiện quy mô lớn, với cơ chế đồng ý rõ ràng và tuân thủ quy định bảo vệ dữ liệu cá nhân.',
    '**Tích hợp cổng thanh toán thật** (thẻ, ví điện tử, chuyển khoản QR), hoàn tiền, xuất hoá đơn điện tử.',
    '**Sự kiện kết hợp trực tiếp và trực tuyến:** phát trực tiếp phiên, hỏi đáp và bình chọn trực tuyến, đo mức độ tương tác.',
    '**Phân tích nâng cao:** bản đồ nhiệt di chuyển của khách từ beacon, báo cáo hiệu quả tài trợ theo thời gian thực, so sánh giữa các sự kiện.',
  ]))
  return out.join('')
}
