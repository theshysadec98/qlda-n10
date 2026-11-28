// PHẦN VI (2/3): 6.3 Thiết kế — kiến trúc (đã xây dựng) và hướng mở rộng, cơ sở dữ liệu (ERD), luồng check-in, giao diện (ảnh chụp prototype).
// Sơ đồ rộng đặt trên trang khổ ngang để chữ trong hình không nhỏ hơn ~7 pt.
import { DEMO, TECH_STACK, PROJECT, BACKEND, CHANGES } from '../project.mjs'
import { byNo } from './data.mjs'

// Ảnh chụp prototype (tools/screenshots), theo thứ tự luồng demo.
const SHOTS = [
  ['01-login', 'Trang đăng nhập demo với 6 thẻ vai trò'],
  ['02-dashboard-organizer', 'Tổng quan của Ban tổ chức: vé đã bán, doanh thu, check-in, ngân sách, cảnh báo khu vực'],
  ['03-events-kanban', 'Sự kiện & Kế hoạch: bảng công việc Kanban của sự kiện'],
  ['04-program', 'Chương trình: agenda theo ngày và phòng, phát hiện trùng lịch'],
  ['05-tickets-buy', `Người tham dự mua vé, áp mã giảm giá ${DEMO.discountCode}`],
  ['06-my-ticket-qr', 'Vé của tôi: vé QR của người tham dự'],
  ['07-checkin-ok', `Check-in thành công với mã vé ${DEMO.ticketCode}`],
  ['08-checkin-dup', 'Quét lại cùng vé: hệ thống báo "Vé đã được check-in"'],
  ['09-iot-map', 'IoT & Thiết bị: mật độ khu vực, nhiệt độ, trạng thái cổng (mô phỏng)'],
  ['10-budget', 'Ngân sách: dự toán, thực chi, thu từ vé và tài trợ'],
  ['11-sponsor-portal', 'Cổng nhà tài trợ: quyền lợi và lượt ghé gian hàng'],
  ['12-vendor-portal', 'Cổng nhà cung cấp: hợp đồng và lịch giao hàng'],
  ['13-feedback-ai', `Đánh giá: NPS và AI tóm tắt phản hồi (sự kiện ${DEMO.pastEvent})`],
  ['14-analytics-ai', 'Phân tích & AI: dự báo lượng khách, gợi ý phân bổ nhân sự (mô phỏng)'],
  ['15-admin-permissions', 'Quản trị: ma trận phân quyền theo vai trò'],
]

export default function design(ctx) {
  const W = ctx.landscapeWidth - 1
  /** Sơ đồ rộng trên trang ngang; số hình lấy theo khoá = tên sơ đồ. */
  const fig = (name, caption, maxHeight = 14.5) => ctx.figure(ctx.diagram(name), caption, { width: W, maxHeight, key: name })
  const out = []
  out.push(ctx.h2('6.3. Thiết kế'))
  out.push(ctx.h3('6.3.1. Kiến trúc tổng thể'))
  out.push(ctx.para(
    `Hệ thống được xây dựng theo kiến trúc **modular monolith** (Hình ${ctx.ref('architecture')}): một ứng dụng backend ${BACKEND.stack} cung cấp **REST API** ` +
      `(tiền tố /api/v1) cho Web SPA viết bằng React, dữ liệu lưu trong **PostgreSQL** 16. Mã nguồn backend chia thành ${BACKEND.modules} phân hệ (mỗi phân hệ là một package) ` +
      'tương ứng các nhóm chức năng của frontend; mỗi phân hệ có ba lớp: Controller chỉ ánh xạ yêu cầu và kiểm tra quyền, Service chứa nghiệp vụ và giao dịch, ' +
      'Repository (Spring Data JPA) chỉ đọc đúng các cột cần dùng. Phần dùng chung (hằng số, tính ngày giờ, ma trận quyền, xử lý lỗi) nằm trong package common. ' +
      `Đây là thay đổi so với kiến trúc chốt tại họp khởi động (nhiều dịch vụ gọi nhau qua RPC, Redis, MQTT broker), được duyệt qua phiếu ${CHANGES[0].id} ngày ${CHANGES[0].date} (mục 7.3).`,
  ))
  out.push(ctx.para(
    'Mọi yêu cầu đi qua lớp web và bảo mật: Spring Security xác thực JWT, kiểm tra quyền theo cùng ma trận phân quyền với frontend, lỗi trả về theo chuẩn ProblemDetail ' +
      'với thông báo tiếng Việt. Frontend chỉ phụ thuộc một interface API có hai bản cài đặt: bản mô phỏng chạy trong trình duyệt (chế độ mock) và client HTTP gọi backend ' +
      '(chế độ http); chọn chế độ bằng biến môi trường lúc build, giao diện giữ nguyên. Số liệu gần thời gian thực (mật độ khu vực, gợi ý nhân sự) được làm mới bằng cách hỏi lại API ' +
      '3 giây một lần (polling). Bộ mô phỏng cảm biến gửi số đo vào API như một thiết bị thật; AI, NFC, IoT và thanh toán vẫn là mô phỏng có gắn nhãn.',
  ))
  out.push(ctx.table('Công nghệ sử dụng theo từng lớp', [['Lớp', 'Công nghệ'], ...TECH_STACK.map((t) => [t.layer, t.tech])], { widths: [4.2, 11.8], size: 10.5 }))
  out.push(ctx.landscape())
  out.push(fig('architecture', 'Kiến trúc tổng thể hệ thống SmartEvent (đã xây dựng: modular monolith Spring Boot, REST API, PostgreSQL)', 14.2))
  out.push(ctx.portrait())

  out.push(ctx.h3('6.3.2. Hướng mở rộng kiến trúc'))
  out.push(ctx.para(
    'Kiến trúc hiện tại đủ cho quy mô sự kiện mẫu và giữ chi phí vận hành thấp. Khi tích hợp thiết bị thật và tải tăng, nhóm dự kiến mở rộng theo ba hướng, ' +
      'không phải viết lại các phân hệ đã có:',
    { keepNext: true },
  ))
  out.push(ctx.bullets([
    `**Gateway thiết bị qua MQTT** (WBS ${byNo('6.7').no}): đầu đọc NFC, cảm biến đếm người và beacon gửi dữ liệu tới MQTT broker; một gateway chuyển số đo vào đúng API số đo hiện có.`,
    '**Đẩy số liệu qua WebSocket** thay cho polling khi số màn hình theo dõi lớn; **Redis** làm cache tra cứu vé và bộ đếm check-in nếu kiểm thử tải cho thấy cần.',
    `**AI thật** (WBS ${byNo('6.8').no}): thay các quy tắc mô phỏng bằng dịch vụ AI qua lớp adapter; khi một phân hệ cần mở rộng riêng, tách package đó thành dịch vụ độc lập.`,
  ]))

  out.push(ctx.h3('6.3.3. Thiết kế cơ sở dữ liệu'))
  out.push(ctx.para(
    `Mô hình dữ liệu được phác thảo từ tuần đầu (ERD v0, WBS ${byNo('1.4').no}) và hoàn thiện ở WBS ${byNo('4.2').no}. Để dễ đọc, ERD được chia thành ba nhóm: ` +
      `bán vé và check-in (Hình ${ctx.ref('erd-ticketing')}), vận hành sự kiện (Hình ${ctx.ref('erd-operations')}), đối tác và tài chính (Hình ${ctx.ref('erd-partners-finance')}). Thực thể trung tâm là **Sự kiện**; hầu hết bảng ` +
      'khác mang khoá ngoại tới sự kiện để tách dữ liệu theo từng sự kiện. Vé tham chiếu loại vé, đơn hàng và người tham dự; mỗi lượt check-in tham chiếu vé, cổng và nhân sự ' +
      'thực hiện. Bảng số đo cảm biến dùng khoá kép (thiết bị, thời điểm) và có chỉ mục theo khu vực, thời điểm.',
  ))
  out.push(ctx.para(
    `Schema được tạo bằng ${BACKEND.migrations} migration Flyway (V0–V${BACKEND.migrations - 1}); thay đổi schema luôn là migration mới. Các quy tắc toàn vẹn đặt ngay ở cơ sở dữ liệu: ` +
      'mã vé duy nhất (không phân biệt hoa thường), mỗi vé chỉ có một lượt check-in, mã giảm giá duy nhất trong một sự kiện, số đo không âm. Số vé bán không vượt hạn mức và ' +
      'số lần dùng mã giảm giá được bảo đảm bằng khoá dòng khi mua (mục 6.4.2). Dữ liệu mẫu được sinh từ cùng bộ sinh dữ liệu của frontend nên hai chế độ mock và http có cùng dữ liệu.',
  ))
  out.push(ctx.h3('6.3.4. Luồng xử lý check-in'))
  out.push(ctx.para(
    `Check-in là chức năng chịu tải cao nhất và quyết định trải nghiệm của khách nên được thiết kế chi tiết bằng biểu đồ tuần tự (Hình ${ctx.ref('checkin-sequence')}). ` +
      'Màn check-in gửi mã vé (đọc từ QR, nhập tay hoặc thẻ NFC mô phỏng) tới POST /api/v1/checkins kèm JWT; sau khi kiểm tra quyền, dịch vụ check-in đọc vé theo mã và **khoá dòng** ' +
      'trong PostgreSQL, rồi kiểm tra lần lượt: vé tồn tại, đúng sự kiện, chưa huỷ, chưa dùng. Khi hợp lệ, dịch vụ đổi vé sang "đã dùng", ghi lượt check-in và nhật ký trong cùng giao dịch; ' +
      'hai cổng quét cùng một vé sẽ xếp hàng chờ khoá nên cổng sau luôn nhận "đã check-in". Vé không hợp lệ không phải lỗi: API trả 200 với lý do cụ thể để màn hình báo đỏ đúng nội dung.',
  ))
  out.push(ctx.para(
    `Chế độ ngoại tuyến cho cổng check-in khi mất mạng (thiết kế ở WBS ${byNo('4.5').no}) thuộc phần tích hợp thiết bị thật: kiểm tra vé theo danh sách đã đồng bộ trước, lưu tạm lượt check-in ` +
      'và gửi lại khi có mạng; máy chủ xử lý trùng lặp theo mã vé và thời điểm.',
  ))
  out.push(ctx.figure(ctx.diagram('erd-ticketing'), 'ERD nhóm bán vé và check-in', { width: 16, maxHeight: 17.5, key: 'erd-ticketing' }))
  out.push(ctx.landscape())
  // Khối trang ngang đặt ngay sau 6.3.3–6.3.4 (hai tiểu mục dẫn chiếu các sơ đồ này).
  out.push(fig('erd-operations', 'ERD nhóm vận hành sự kiện (chương trình, nhân sự, khu vực, thiết bị IoT)'))
  out.push(fig('erd-partners-finance', 'ERD nhóm đối tác và tài chính (nhà cung cấp, tài trợ, ngân sách, đánh giá)'))
  out.push(fig('checkin-sequence', 'Biểu đồ tuần tự luồng check-in (REST, khoá dòng vé trong PostgreSQL)'))
  out.push(ctx.portrait())

  out.push(ctx.h3('6.3.5. Thiết kế giao diện'))
  out.push(ctx.para(
    'Giao diện dùng bố cục quản trị quen thuộc: thanh bên trái liệt kê phân hệ theo vai trò, thanh trên cùng có bộ chọn sự kiện, chuyển vai trò demo và chuông thông báo. ' +
      'Màn check-in và vé của khách được tối ưu cho điện thoại (nút lớn, màu xanh/đỏ rõ ràng cho kết quả); các màn quản lý tối ưu cho máy tính nhưng không vỡ trên điện thoại. ' +
      `Wireframe và UI kit được duyệt ở WBS ${byNo('4.4').no}; các hình dưới đây chụp trực tiếp từ prototype khi chạy kịch bản demo trên sự kiện "${DEMO.eventName}".`,
  ))
  for (const [file, caption] of SHOTS) out.push(ctx.figure(ctx.shot(file), `Prototype – ${caption}`, { width: 15, maxHeight: 10 }))
  out.push(ctx.figure([ctx.shot('16-mobile-checkin'), ctx.shot('17-mobile-ticket')], 'Prototype trên điện thoại: màn check-in (trái) và vé QR của khách (phải)', { width: 6, maxHeight: 13 }))
  out.push(ctx.para(`Toàn bộ ảnh được sinh tự động bằng kịch bản Playwright của prototype, bảo đảm khớp với phiên bản nộp ngày ${PROJECT.reportDate}.`))
  return out.join('')
}
