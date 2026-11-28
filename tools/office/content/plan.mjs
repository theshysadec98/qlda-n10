// Dòng thời gian (PHASES) và WBS (báo cáo tại 10/12/2026).
// Trạng thái dòng WBS (statusOf): dòng có tiến độ thực tế ghi nhận (`actual`) là "Hoàn thành" nếu có ngày kết thúc, "Đang làm" nếu mới có
// ngày bắt đầu; dòng khác lấy theo
// giai đoạn: giai đoạn "Hoàn thành" → "Hoàn thành", còn lại → "Kế hoạch". Trạng thái giai đoạn ghi trong PHASES phải khớp với
// phaseStatusOf (tất cả dòng xong → "Hoàn thành", một phần → "Đang làm", chưa dòng nào → "Kế hoạch"); project.test.mjs kiểm tra.

export const PHASES = [
  { no: 1, name: 'Khởi động & lập kế hoạch', start: '20/11/2026', end: '27/11/2026', status: 'Hoàn thành' },
  { no: 2, name: 'Khảo sát & thu thập yêu cầu', start: '23/11/2026', end: '30/11/2026', status: 'Hoàn thành' },
  { no: 3, name: 'Phân tích (use case, đặc tả)', start: '30/11/2026', end: '04/12/2026', status: 'Hoàn thành' },
  { no: 4, name: 'Thiết kế (kiến trúc, ERD, UI)', start: '01/12/2026', end: '09/12/2026', status: 'Hoàn thành' },
  { no: 5, name: 'Prototype frontend', start: '25/11/2026', end: '10/12/2026', status: 'Hoàn thành' },
  // GĐ 6: backend, CSDL, bảo mật, dữ liệu mẫu, kết nối frontend và test API đã làm sớm (23/11–05/12/2026); phần còn lại là kế hoạch.
  { no: 6, name: 'Lập trình backend & tích hợp', start: '11/12/2026', end: '08/01/2027', status: 'Đang làm' },
  { no: 7, name: 'Kiểm thử hệ thống & UAT', start: '11/01/2027', end: '29/01/2027', status: 'Kế hoạch' },
  { no: 8, name: 'Cài đặt & triển khai', start: '01/02/2027', end: '05/02/2027', status: 'Kế hoạch' },
  { no: null, name: 'Nghỉ Tết Đinh Mùi', start: '06/02/2027', end: '14/02/2027', status: '—' },
  { no: 9, name: 'Đào tạo & chuyển giao', start: '15/02/2027', end: '19/02/2027', status: 'Kế hoạch' },
  { no: 10, name: 'Nghiệm thu & đóng dự án', start: '22/02/2027', end: '26/02/2027', status: 'Kế hoạch' },
]

const BINH = 'Bùi Thị Thanh Bình'
const PHUC = 'Nguyễn Xuân Phúc'
const DAT = 'Lương Duy Đạt'
const HOANG = 'Lý Minh Hoàng'
const NHAN = 'Hà Văn Nhân'
const TIEN = 'Nguyễn Xuân Tiến'

export const DONE = 'Hoàn thành'
export const DOING = 'Đang làm'
export const PLANNED = 'Kế hoạch'

/**
 * Trạng thái một dòng WBS tại ngày báo cáo. `actual` = [bắt đầu, kết thúc | null]: tiến độ thực tế ghi nhận, ghi đè trạng thái suy ra
 * từ giai đoạn (có ngày kết thúc → Hoàn thành, chưa có → Đang làm); không có `actual` thì theo giai đoạn chứa dòng.
 */
export function statusOf({ phase, actual }) {
  if (actual) return actual[1] ? DONE : DOING
  const p = PHASES.find((x) => x.no === phase)
  if (!p) throw new Error(`Không có giai đoạn ${phase}`)
  return p.status === DONE ? DONE : PLANNED
}

/** Trạng thái giai đoạn suy ra từ các dòng của nó. */
export function phaseStatusOf(rows) {
  const done = rows.filter((r) => r.status === DONE).length
  const started = rows.filter((r) => r.status !== PLANNED).length
  return done === rows.length ? DONE : started > 0 ? DOING : PLANNED
}

/** opts.actual: [bắt đầu, kết thúc | null] — tiến độ thực tế ghi nhận (kết thúc null = đang làm). */
const row = (no, task, detail, owner, reviewer, start, reviewAt, end, note = '', opts = {}) => {
  const phase = Number(no.split('.')[0])
  const actual = opts.actual ?? null
  const r = { no, phase, task, detail, owner, reviewer, start, reviewAt, end, note, actual, actualStart: actual?.[0] ?? null, actualEnd: actual?.[1] ?? null }
  return { ...r, status: statusOf(r) }
}

/**
 * Đầu vào của các hạng mục có tiến độ thực tế ghi nhận trước kế hoạch: hạng mục chỉ được bắt đầu khi mọi đầu vào đã xong
 * (ngày kết thúc thực tế nếu có, ngược lại ngày kết thúc kế hoạch). project.test.mjs kiểm tra.
 */
export const DEPENDS_ON = {
  '6.1': ['3.5', '4.1', '4.2'],
  '6.2': ['4.3', '6.1'],
  '6.3': ['4.3', '6.1'],
  '6.4': ['4.3', '6.1'],
  '6.5': ['4.3', '6.1'],
  '6.9': ['4.3', '6.1'],
  '6.11': ['6.1'],
}

/** Yêu cầu thay đổi đã được duyệt (mục 7.3 của báo cáo). Biên bản họp lần 1 giữ nguyên quyết định ngày 20/11. */
export const CHANGES = [
  {
    id: 'CR-01', date: '04/12/2026', wbs: '4.1', by: 'Lý Minh Hoàng', approvedBy: 'Bùi Thị Thanh Bình và đại diện khách hàng',
    change: 'Đổi kiến trúc chốt tại họp khởi động (REST gateway trước nhiều dịch vụ gọi nhau qua RPC, Redis, MQTT broker, WebSocket) sang modular monolith Spring Boot cung cấp REST API, PostgreSQL',
    reason: 'Đội 6 người trong 14 tuần và quy mô sự kiện mẫu không cần nhiều dịch vụ; một ứng dụng dễ kiểm thử, triển khai và giữ chi phí vận hành thấp',
    impact: 'Không đổi phạm vi chức năng, tiến độ và dự toán; MQTT, WebSocket, Redis chuyển thành hướng mở rộng khi tích hợp thiết bị thật (WBS 6.7) và khi kiểm thử tải cho thấy cần',
  },
]

export const WBS = [
  // 1. Khởi động & lập kế hoạch
  row('1.1', 'Họp khởi động dự án', 'Thống nhất mục tiêu, phạm vi (6 role, 13 phân hệ), tech stack và phân công giai đoạn 1', BINH, HOANG, '20/11/2026', '20/11/2026', '20/11/2026', 'Biên bản họp lần 1'),
  row('1.2', 'Lập kế hoạch tổng thể và WBS', 'Điều lệ dự án, kế hoạch tổng thể 14 tuần, phân rã WBS/backlog, tạo không gian quản lý công việc', BINH, HOANG, '21/11/2026', '25/11/2026', '27/11/2026', 'Kế hoạch dự án, bảng phân công'),
  row('1.3', 'Khởi tạo mã nguồn và môi trường', 'Repository GitHub, quy ước nhánh và coding convention, base project backend, Docker Compose (PostgreSQL)', HOANG, NHAN, '21/11/2026', '26/11/2026', '27/11/2026', 'Repo + README cài đặt', { actual: ['23/11/2026', '27/11/2026'] }),
  row('1.4', 'Phác thảo ERD bản đầu', 'Xác định thực thể chính: Sự kiện, Phiên, Vé, Người tham dự, Check-in, Nhân sự, Nhà cung cấp, Tài trợ, Ngân sách, Thiết bị IoT', NHAN, HOANG, '21/11/2026', '26/11/2026', '27/11/2026', 'ERD v0'),
  row('1.5', 'Kế hoạch kiểm thử và giả lập dữ liệu', 'Kế hoạch kiểm thử tổng thể; nghiên cứu luồng dữ liệu check-in QR/NFC và cảm biến IoT; kịch bản giả lập dữ liệu', TIEN, BINH, '23/11/2026', '25/11/2026', '25/11/2026', 'Test plan v1'),

  // 2. Khảo sát & thu thập yêu cầu
  row('2.1', 'Khảo sát Ban tổ chức', 'Lập bộ câu hỏi; phỏng vấn quy trình lập kế hoạch, chương trình, bán vé, ngân sách; phác thảo wireframe luồng chính', PHUC, BINH, '23/11/2026', '26/11/2026', '26/11/2026', 'Biên bản phỏng vấn'),
  row('2.2', 'Khảo sát nhân sự/TNV và quy trình check-in', 'Quan sát quy trình soát vé tại cổng, ca làm, điểm nghẽn giờ cao điểm', TIEN, PHUC, '24/11/2026', '27/11/2026', '27/11/2026', 'Phiếu khảo sát'),
  row('2.3', 'Khảo sát nhà tài trợ và nhà cung cấp', 'Quyền lợi tài trợ, cách đo lượt ghé gian hàng; hợp đồng, lịch giao/lắp đặt, thanh toán nhà cung cấp', BINH, PHUC, '25/11/2026', '27/11/2026', '28/11/2026', 'Tổng hợp nhu cầu đối tác'),
  row('2.4', 'Khảo sát hạ tầng địa điểm và thiết bị IoT/NFC', 'Mạng tại địa điểm, vị trí cổng, đầu đọc NFC, cảm biến đếm người, beacon; khả năng tương thích camera điện thoại khi quét QR', TIEN, HOANG, '26/11/2026', '28/11/2026', '29/11/2026', 'Danh mục thiết bị đề xuất'),
  row('2.5', 'Tổng hợp tài liệu yêu cầu', 'Tài liệu đặc tả yêu cầu (SRS) sơ bộ; xác nhận phạm vi với khách hàng', PHUC, BINH, '27/11/2026', '29/11/2026', '29/11/2026', 'SRS v1 đã được khách hàng xác nhận'),

  // 3. Phân tích
  row('3.1', 'Biểu đồ use case tổng quát', 'Use case tổng quát cho 6 role và 13 phân hệ + Quản trị', PHUC, BINH, '30/11/2026', '01/12/2026', '01/12/2026', 'Sơ đồ use case'),
  row('3.2', 'Đặc tả use case: Sự kiện, Chương trình, Người tham dự, Vé', 'Luồng chính, luồng phụ, điều kiện trước/sau, quy tắc nghiệp vụ (hạn mức vé, mã giảm giá, trùng phòng/giờ)', PHUC, NHAN, '30/11/2026', '02/12/2026', '02/12/2026', 'Đặc tả use case'),
  row('3.3', 'Đặc tả use case: Check-in, Nhân sự, IoT & Thiết bị', 'Quy tắc vé hợp lệ/đã dùng/sai sự kiện/đã huỷ; ca làm; ngưỡng cảnh báo quá tải', TIEN, HOANG, '01/12/2026', '03/12/2026', '03/12/2026', 'Đặc tả use case'),
  row('3.4', 'Đặc tả use case: Nhà cung cấp, Tài trợ, Ngân sách, Đánh giá, Phân tích & AI', 'Quy trình đơn hàng, quyền lợi tài trợ, thu chi và cảnh báo vượt ngân sách, NPS, gợi ý AI', BINH, PHUC, '01/12/2026', '03/12/2026', '03/12/2026', 'Đặc tả use case'),
  row('3.5', 'Ma trận phân quyền và yêu cầu phi chức năng', 'Quyền theo role × phân hệ × hành động; hiệu năng giờ cao điểm, bảo mật và bảo vệ dữ liệu cá nhân', HOANG, TIEN, '02/12/2026', '04/12/2026', '04/12/2026', 'Ma trận phân quyền'),

  // 4. Thiết kế
  row('4.1', 'Thiết kế kiến trúc tổng thể', 'Modular monolith Spring Boot cung cấp REST API cho client, PostgreSQL, xác thực JWT; định hướng mở rộng cho thiết bị và realtime', HOANG, NHAN, '01/12/2026', '04/12/2026', '04/12/2026', 'Sơ đồ kiến trúc'),
  row('4.2', 'Hoàn thiện ERD và thiết kế CSDL', 'Chuẩn hoá bảng, khoá, chỉ mục và ràng buộc toàn vẹn cho PostgreSQL; migration bằng Flyway', NHAN, HOANG, '01/12/2026', '04/12/2026', '05/12/2026', 'ERD v1'),
  row('4.3', 'Thiết kế API contract', 'Đặc tả REST (OpenAPI) khớp interface API của frontend: tên trường, giá trị enum, mã lỗi và thông báo lỗi tiếng Việt', NHAN, HOANG, '04/12/2026', '08/12/2026', '08/12/2026', 'OpenAPI'),
  row('4.4', 'Thiết kế wireframe và UI kit', 'Bố cục quản trị theo role, màn check-in và vé QR tối ưu điện thoại, bộ component dùng chung', PHUC, DAT, '03/12/2026', '05/12/2026', '05/12/2026', 'Wireframe + UI kit'),
  row('4.5', 'Thiết kế tích hợp IoT/NFC', 'Luồng dữ liệu đầu đọc NFC và cảm biến qua MQTT; chế độ check-in offline và đồng bộ lại', HOANG, TIEN, '05/12/2026', '08/12/2026', '09/12/2026', 'Sơ đồ luồng dữ liệu'),
  row('4.6', 'Thiết kế test case', 'Sinh test case từ use case; ưu tiên check-in, phân quyền, ngân sách, dữ liệu rỗng', TIEN, PHUC, '05/12/2026', '09/12/2026', '09/12/2026', 'Bộ test case'),

  // 5. Prototype frontend
  row('5.1', 'Khởi tạo base frontend', 'Vite + React + TypeScript strict, Tailwind, shadcn/ui, router, cấu trúc theo phân hệ', DAT, HOANG, '25/11/2026', '27/11/2026', '27/11/2026', 'Base project'),
  row('5.2', 'Lớp API mô phỏng, dữ liệu mẫu, đăng nhập demo', 'API giả lưu localStorage, dữ liệu mẫu tiếng Việt, đăng nhập demo theo 6 role', DAT, NHAN, '28/11/2026', '01/12/2026', '02/12/2026', ''),
  row('5.3', 'Prototype Tổng quan, Sự kiện & Kế hoạch, Chương trình', 'Dashboard theo role, wizard tạo sự kiện, Kanban, timeline, agenda và phát hiện trùng lịch', DAT, PHUC, '02/12/2026', '04/12/2026', '04/12/2026', ''),
  row('5.4', 'Prototype Người tham dự, Vé, Check-in', 'Danh sách khách, loại vé, mã giảm giá, vé QR; check-in bằng camera, nhập mã, chạm NFC (mô phỏng)', DAT, TIEN, '03/12/2026', '06/12/2026', '07/12/2026', 'Mã vé demo VTS-DEMO-01'),
  row('5.5', 'Prototype Nhân sự, Nhà cung cấp, Tài trợ, Ngân sách, Đánh giá, IoT, Phân tích & AI', 'Ca làm, cổng đối tác, thu chi, NPS, bản đồ mật độ, dự báo và trợ lý AI (mô phỏng); áp ma trận phân quyền (3.5) cho menu, route guard và nút thao tác', DAT, HOANG, '05/12/2026', '08/12/2026', '09/12/2026', ''),
  row('5.6', 'Kiểm thử prototype và quay video demo', 'Chạy kịch bản demo 6 bước, kiểm tra 6 role, sửa lỗi, chụp ảnh màn hình, quay video', TIEN, DAT, '08/12/2026', '10/12/2026', '10/12/2026', 'Video demo'),
  row('5.7', 'Hoàn thiện hồ sơ quản lý dự án', 'Báo cáo, bảng phân công, slide, biên bản họp thống nhất số liệu', BINH, PHUC, '06/12/2026', '09/12/2026', '10/12/2026', 'Báo cáo tại 10/12/2026'),

  // 6. Lập trình backend & tích hợp
  row('6.1', 'Nền tảng backend, xác thực và phân quyền', 'Spring Boot 3.4 (Java 21) dạng modular monolith; PostgreSQL 16 + Flyway; dữ liệu mẫu dùng chung với frontend; JWT, ma trận phân quyền phía máy chủ, phạm vi dữ liệu theo tài khoản, nhật ký thao tác', HOANG, NHAN, '11/12/2026', '17/12/2026', '18/12/2026', '', { actual: ['05/12/2026', '07/12/2026'] }),
  row('6.2', 'Phân hệ Sự kiện, Chương trình, Người tham dự', 'REST API sự kiện, mốc, công việc Kanban, phiên/phòng/diễn giả, phát hiện trùng lịch; lịch cá nhân và nhập danh sách người tham dự', NHAN, HOANG, '11/12/2026', '17/12/2026', '18/12/2026', '', { actual: ['08/12/2026', '09/12/2026'] }),
  row('6.3', 'Phân hệ Vé và đơn hàng', 'Loại vé, hạn mức, cửa sổ bán, mã giảm giá, đơn hàng; khoá dòng để không bán quá vé cuối; thanh toán vẫn là mô phỏng', NHAN, HOANG, '19/12/2026', '25/12/2026', '25/12/2026', '', { actual: ['09/12/2026', '10/12/2026'] }),
  row('6.4', 'Phân hệ Check-in', 'Kiểm tra vé QR/mã/NFC (mô phỏng), khoá dòng vé chống check-in trùng giữa hai cổng; số liệu trên màn hình làm mới bằng polling 3 giây', HOANG, TIEN, '21/12/2026', '29/12/2026', '30/12/2026', '', { actual: ['08/12/2026', '10/12/2026'] }),
  row('6.5', 'Phân hệ Nhân sự, Nhà cung cấp, Tài trợ, Ngân sách, Đánh giá, IoT và AI mô phỏng', 'Ca làm, hợp đồng và giao hàng, quyền lợi tài trợ, thu chi, NPS; nhận số đo cảm biến từ bộ mô phỏng qua REST; AI mô phỏng theo quy tắc', NHAN, BINH, '26/12/2026', '07/01/2027', '08/01/2027', '', { actual: ['10/12/2026', null] }),
  row('6.6', 'Đặt mua và nghiệm thu thiết bị IoT/NFC', 'Chốt cấu hình và nhà cung cấp, đặt hàng trước 15/12/2026; nhận hàng, kiểm tra và nghiệm thu đầu đọc NFC, cảm biến, beacon, gateway, máy tính bảng trước 28/12/2026', HOANG, BINH, '11/12/2026', '28/12/2026', '28/12/2026', 'Biên bản nhận thiết bị'),
  row('6.7', 'Tích hợp IoT và đầu đọc NFC thật', 'Gateway MQTT nhận dữ liệu cảm biến đếm người, beacon, trạng thái cổng NFC trên thiết bị thật và chuyển vào API số đo; cảnh báo quá tải', HOANG, TIEN, '29/12/2026', '05/01/2027', '06/01/2027', ''),
  row('6.8', 'Tích hợp dịch vụ AI thật và cổng thanh toán', 'Thay AI mô phỏng bằng dịch vụ AI (mô hình ngôn ngữ lớn) qua lớp adapter: dự báo lượng khách, gợi ý phân bổ nhân sự, tóm tắt phản hồi, trợ lý hỏi đáp; cổng thanh toán ở chế độ sandbox', PHUC, HOANG, '28/12/2026', '07/01/2027', '08/01/2027', ''),
  row('6.9', 'Kết nối frontend với backend thật', 'Client HTTP cho interface API, chuyển chế độ mock/http bằng biến môi trường, giữ nguyên giao diện; luồng demo 6 bước chạy trên backend', DAT, HOANG, '21/12/2026', '07/01/2027', '08/01/2027', '', { actual: ['09/12/2026', null] }),
  row('6.10', 'Thiết kế UI chi tiết và hỗ trợ tích hợp frontend', 'Hoàn thiện giao diện theo phản hồi khách hàng, trạng thái lỗi/rỗng/đang tải, hỗ trợ frontend khi nối thiết bị và AI thật', PHUC, DAT, '11/12/2026', '23/12/2026', '24/12/2026', ''),
  row('6.11', 'Viết test tự động cho API', 'Unit test (JUnit 5, Mockito) và integration test trên PostgreSQL thật (Docker tự khởi động khi chạy test) cho từng phân hệ; contract test chạy cùng kịch bản trên mock và API thật', TIEN, NHAN, '14/12/2026', '07/01/2027', '08/01/2027', 'Bộ test API', { actual: ['10/12/2026', null] }),
  row('6.12', 'Giám sát, kiểm soát tiến độ/rủi ro, họp tuần (giai đoạn lập trình)', 'Theo dõi tiến độ theo WBS, cập nhật sổ rủi ro, họp tuần với nhóm và báo cáo tiến độ cho khách hàng', BINH, HOANG, '11/12/2026', '08/01/2027', '08/01/2027', 'Báo cáo tuần'),

  // 7. Kiểm thử hệ thống & UAT
  row('7.1', 'Kiểm thử tích hợp và hồi quy', 'Chạy bộ test case trên môi trường staging, kiểm thử tự động API và giao diện', TIEN, HOANG, '11/01/2027', '19/01/2027', '20/01/2027', ''),
  row('7.2', 'Kiểm thử hiệu năng và bảo mật', 'JMeter mô phỏng giờ cao điểm check-in; rà soát phân quyền và bảo vệ dữ liệu cá nhân', TIEN, NHAN, '18/01/2027', '21/01/2027', '22/01/2027', ''),
  row('7.3', 'Sửa lỗi sau kiểm thử', 'Sửa lỗi theo mức ưu tiên, kiểm thử lại', DAT, TIEN, '13/01/2027', '26/01/2027', '27/01/2027', ''),
  row('7.4', 'Kiểm thử chấp nhận (UAT)', 'Ban tổ chức chạy thử một sự kiện mẫu khoảng 200 khách; ghi nhận phản hồi, ký biên bản UAT', BINH, TIEN, '25/01/2027', '28/01/2027', '29/01/2027', 'Biên bản UAT'),
  row('7.5', 'Giám sát, kiểm soát tiến độ/rủi ro, họp tuần (giai đoạn kiểm thử)', 'Theo dõi lỗi và tiến độ sửa lỗi, cập nhật sổ rủi ro, họp tuần, chuẩn bị điều kiện cho UAT', BINH, HOANG, '11/01/2027', '29/01/2027', '29/01/2027', 'Báo cáo tuần'),

  // 8. Cài đặt & triển khai
  row('8.1', 'Chuẩn bị hạ tầng production', 'Máy chủ cloud, CSDL, sao lưu, giám sát, CI/CD', HOANG, NHAN, '01/02/2027', '02/02/2027', '03/02/2027', ''),
  row('8.2', 'Lắp đặt thiết bị tại địa điểm', 'Lắp đầu đọc NFC, cảm biến đếm người, beacon, máy tính bảng check-in; kiểm tra kết nối', TIEN, HOANG, '02/02/2027', '04/02/2027', '04/02/2027', 'Biên bản lắp đặt'),
  row('8.3', 'Chuyển dữ liệu và đưa vào vận hành', 'Nhập dữ liệu khách hàng, smoke test sau triển khai, chuẩn bị phương án quay lui; hypercare: trực hỗ trợ ngày đầu vận hành và trực sự cố nghiêm trọng (on-call) trong kỳ nghỉ Tết', NHAN, TIEN, '04/02/2027', '05/02/2027', '05/02/2027', 'Hoàn tất trước Tết; có lịch trực on-call'),

  // 9. Đào tạo & chuyển giao
  row('9.1', 'Biên soạn tài liệu hướng dẫn sử dụng', 'Hướng dẫn theo từng role, câu hỏi thường gặp, quy trình xử lý sự cố tại cổng', PHUC, BINH, '15/02/2027', '16/02/2027', '17/02/2027', 'Tài liệu HDSD'),
  row('9.2', 'Đào tạo người dùng', 'Đào tạo Ban tổ chức và quản trị hệ thống; đào tạo nhân sự/TNV sử dụng màn check-in', PHUC, DAT, '17/02/2027', '18/02/2027', '19/02/2027', 'Danh sách học viên'),
  row('9.3', 'Chuyển giao kỹ thuật', 'Bàn giao mã nguồn, tài liệu kiến trúc, tài khoản quản trị, hướng dẫn vận hành', HOANG, BINH, '18/02/2027', '19/02/2027', '19/02/2027', 'Biên bản bàn giao'),

  // 10. Nghiệm thu & đóng dự án
  row('10.1', 'Nghiệm thu với khách hàng', 'Đối chiếu yêu cầu, demo nghiệm thu, ký biên bản nghiệm thu', BINH, HOANG, '22/02/2027', '23/02/2027', '24/02/2027', 'Biên bản nghiệm thu'),
  row('10.2', 'Tổng kết và đóng dự án', 'Báo cáo tổng kết, bài học kinh nghiệm, lưu trữ hồ sơ, kế hoạch bảo hành', BINH, PHUC, '24/02/2027', '25/02/2027', '26/02/2027', 'Báo cáo tổng kết'),
]
