// PHẦN VI (3/3): 6.4 Lập trình, 6.5 Kiểm thử, 6.6 Cài đặt và triển khai, 6.7 Đào tạo và chuyển giao.
// Frontend và backend (REST, PostgreSQL) đã xong; thiết bị IoT/NFC thật, AI thật, kiểm thử tải/bảo mật, UAT, triển khai, đào tạo là KẾ HOẠCH.
import { DEMO, PROJECT, PROTOTYPE, BACKEND, MODULES, ROLES, KPI } from '../project.mjs'
import { byNo, wbsInPhase, memberShort } from './data.mjs'
import backendSection from './p06-backend.mjs'

// Test case lấy từ test tự động của frontend (Vitest), backend (JUnit) và Review Focus của dự án.
const FE_CASES = [
  ['Check-in', 'Nhập mã vé hợp lệ lần đầu', `Mã ${DEMO.ticketCode}`, 'Báo xanh "Check-in thành công", bộ đếm tăng 1'],
  ['Check-in', 'Quét lại vé đã check-in', `Mã ${DEMO.ticketCode} lần 2`, 'Báo đỏ "Vé đã được check-in" kèm giờ và cổng lần trước'],
  ['Check-in', 'Mã vé không tồn tại / chuỗi rỗng', 'QR bất kỳ, ô nhập rỗng', 'Báo "Không tìm thấy vé" / "Chưa nhập mã vé"; không lỗi màn hình'],
  ['Check-in', 'Vé của sự kiện khác, vé đã huỷ', 'Mã vé sự kiện khác; vé huỷ', 'Báo đúng lý do (sai sự kiện được kiểm tra trước đã huỷ)'],
  ['Check-in', 'Trình duyệt chặn camera hoặc không có camera', 'Từ chối quyền camera', 'Hiện hướng dẫn; tab "Nhập mã" và "Chạm NFC" vẫn dùng được'],
  ['Check-in', 'Chạm thẻ NFC mô phỏng', 'Chọn thẻ mẫu, bấm "Chạm thẻ"', 'Check-in ghi phương thức NFC; QR đọc lặp chỉ gửi một lần'],
  ['Vé', 'Mua vé với mã giảm giá', `Mã ${DEMO.discountCode}`, `Giảm ${DEMO.discountPct}%, tăng số vé đã bán, phát hành vé QR, ghi doanh thu`],
  ['Vé', 'Vượt hạn mức / ngoài thời gian bán / mã sai', 'Số lượng > hạn mức; mã không tồn tại', 'Từ chối với thông báo tiếng Việt, dữ liệu không đổi'],
  ['Phân quyền', 'Vai trò mở URL không có quyền', 'Nhà cung cấp gõ /budget', 'Chuyển sang trang 403, không lộ dữ liệu'],
  ['Phân quyền', 'Nhà cung cấp chỉ thấy dữ liệu của mình', 'Đăng nhập vai trò Nhà cung cấp', 'Chỉ hiện hợp đồng, đơn giao hàng của nhà cung cấp đó'],
  ['Sự kiện', 'Sự kiện mới chưa có dữ liệu', 'Tạo sự kiện bằng wizard', 'Mọi trang hiện trạng thái rỗng; không có NaN, tỉ lệ = 0%'],
  ['Chương trình', 'Phát hiện trùng lịch', 'Hai phiên cùng phòng chồng giờ; diễn giả ở hai phòng', 'Cảnh báo xung đột; phiên nối tiếp sát nhau không bị báo'],
  ['Ngân sách', 'Thực chi vượt dự toán', 'Nhập khoản chi lớn hơn dự toán', 'Hạng mục đánh dấu vượt, cảnh báo; tổng thu chi đúng'],
  ['IoT', 'Khu vực quá tải', `Mật độ ≥ ${KPI.overloadPct}% sức chứa`, `Khu chuyển "Quá tải", sinh cảnh báo; ≥ ${KPI.busyPct}% là "Đông"`],
  ['Đánh giá', 'Tính NPS và kiểm tra dữ liệu nhập', 'Không có phản hồi; điểm 0–10', 'NPS = 0 khi rỗng; NPS = % ủng hộ − % phản đối; chưa chọn điểm thì báo lỗi, không gửi'],
  ['Người tham dự', 'Nhập CSV có dòng lỗi', 'File CSV lẫn dòng hợp lệ và dòng thiếu trường bắt buộc', 'Xem trước tách riêng dòng hợp lệ và dòng lỗi; chỉ thêm các dòng hợp lệ'],
  ['Dữ liệu demo', 'localStorage hỏng hoặc sai phiên bản', 'JSON lỗi, sai schemaVersion', 'Tự sinh lại dữ liệu mẫu, không trắng màn hình'],
  ['Dữ liệu demo', 'Làm mới dữ liệu theo ngày', 'Mở app sang ngày mới', 'Sinh lại dữ liệu; sự kiện demo luôn "đang diễn ra" hôm nay'],
]
const BE_CASES = [
  ['API – Vé', 'Hai người cùng mua vé cuối cùng', 'Hai yêu cầu mua song song, loại vé còn 1', 'Đúng một đơn thành công, yêu cầu kia nhận 409 "Hết vé"; không bán quá hạn mức'],
  ['API – Vé', 'Hai người cùng dùng lượt cuối của mã giảm giá', 'Hai yêu cầu song song, mã còn 1 lượt', 'Đúng một đơn được giảm giá, yêu cầu kia bị từ chối; số lượt dùng không vượt giới hạn'],
  ['API – Check-in', 'Hai cổng quét cùng một vé cùng lúc', 'Hai yêu cầu POST /checkins song song', 'Đúng một lượt hợp lệ, cổng kia nhận "đã check-in"; chỉ một dòng check-in được ghi'],
  ['API – Bảo mật', 'Token hết hạn, sai chữ ký, alg none, HS512', 'Gọi API có quyền với token lỗi', 'Trả 401 ProblemDetail; không lộ dữ liệu'],
  ['API – Bảo mật', 'Vai trò thiếu quyền gọi API ghi', 'Nhà cung cấp gọi API ghi ngân sách', 'Trả 403 ProblemDetail; dữ liệu không đổi'],
  ['API – Phạm vi', 'Đọc bản ghi của người khác theo id', 'Người tham dự đọc hồ sơ người tham dự khác', 'Trả 404 "Không tìm thấy …"; với tham số lọc của đối tác khác chỉ nhận dữ liệu của mình'],
  ['API – IoT', 'Nhận số đo cảm biến không hợp lệ', 'Thiết bị không tồn tại, số người âm, thời điểm ở tương lai', 'Trả 400 với thông báo tiếng Việt; cả lô bị từ chối, không ghi dòng nào'],
  ['Tích hợp', 'Contract test mock và API thật', `${PROTOTYPE.contractScenarios} kịch bản: mua vé ${DEMO.discountCode}, check-in hai lần, phạm vi nhà cung cấp…`, 'Cùng kết quả trên bản mô phỏng và trên backend'],
  ['Tích hợp', 'Kịch bản demo 6 bước trên backend', 'Playwright, web chế độ http', 'Cả 6 bước đạt, không lỗi trang hay lỗi console'],
]

export default function build(ctx) {
  const out = []
  out.push(ctx.h2('6.4. Lập trình'))
  out.push(ctx.h3('6.4.1. Frontend (đã hoàn thành)'))
  out.push(ctx.para(
    `Đến ngày ${PROJECT.reportDate}, nhóm đã hoàn thành **frontend** chạy được của hệ thống (thư mục ${PROTOTYPE.path}). Frontend có đủ ${MODULES.length} phân hệ ` +
      `nghiệp vụ, phân hệ Quản trị và ${ROLES.length} vai trò, dựng bằng Vite + React + TypeScript chế độ strict, Tailwind CSS và shadcn/ui; dữ liệu đọc ghi qua TanStack Query ` +
      'tới một lớp API có hai chế độ: **mock** (dữ liệu mẫu tiếng Việt lưu trong localStorage, dùng để demo không cần máy chủ) và **http** (gọi backend thật, mục 6.4.2). ' +
      `Dữ liệu mẫu được sinh cố định theo ngày nên buổi demo nào cũng có sự kiện "${DEMO.eventName}" đang diễn ra.`,
  ))
  out.push(ctx.para(
    'Mã nguồn tổ chức theo phân hệ (mỗi phân hệ có route, hook, quy tắc nghiệp vụ, trang và component riêng); quy tắc nghiệp vụ như kiểm tra vé, tính ngân sách, NPS, ' +
      'phát hiện trùng lịch, mức mật độ IoT nằm ở các hàm thuần có unit test, và được backend dùng lại cùng bộ số liệu test. AI, IoT, NFC và thanh toán là **mô phỏng có kiểm soát** ' +
      'và đều gắn nhãn "Mô phỏng" trên giao diện; riêng quét QR bằng camera là thật.',
  ))
  out.push(backendSection(ctx))

  out.push(ctx.h2('6.5. Kiểm thử'))
  out.push(ctx.para(
    'Chiến lược kiểm thử gồm năm mức: kiểm thử đơn vị cho quy tắc nghiệp vụ (frontend và backend), kiểm thử component/trang cho giao diện, integration test API trên PostgreSQL thật, ' +
      'contract test giữa frontend và backend, kiểm thử luồng đầu cuối theo kịch bản demo; kiểm thử chấp nhận với khách hàng ở giai đoạn 7. Test case được sinh từ đặc tả use case và ' +
      'ưu tiên vùng rủi ro cao: check-in, phân quyền, ngân sách, dữ liệu rỗng và tranh chấp dữ liệu. ' +
      `Bảng ${ctx.nt()} liệt kê các test case chính đã được tự động hoá và chạy đạt.`,
    { keepNext: true },
  ))
  out.push(ctx.table('Kịch bản kiểm thử chính (frontend, backend và tích hợp)', [
    ['Mã', 'Phân hệ', 'Kịch bản', 'Dữ liệu / thao tác', 'Kết quả mong đợi', 'Kết quả'],
    ...[...FE_CASES, ...BE_CASES].map(([mod, name, data, expect], i) => [
      { text: `TC${String(i + 1).padStart(2, '0')}`, align: 'center' }, mod, name, data, expect, { text: 'Đạt', align: 'center', shade: 'E2EFDA' },
    ]),
  ], { widths: [1.2, 2.0, 3.4, 3.4, 4.6, 1.4], size: 9.5 }))
  const fe = `hơn ${PROTOTYPE.testsAtLeast} test trong hơn ${PROTOTYPE.testFilesAtLeast} file`
  out.push(ctx.para(
    `Kết quả tại ngày báo cáo: frontend ${fe} đều đạt (Vitest + Testing Library), kiểm tra kiểu TypeScript và lint sạch; ` +
      `backend **hơn ${BACKEND.unitTestsAtLeast} unit test** (${BACKEND.unitTestClasses} lớp) và **hơn ${BACKEND.itTestsAtLeast} integration test** (${BACKEND.itTestClasses} lớp, PostgreSQL thật do Docker khởi động) ` +
      `đều đạt trong một lần chạy mvnw verify, cùng bước kiểm tra định dạng Spotless. Contract test đạt ${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets}/${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets} ` +
      `(${PROTOTYPE.contractScenarios} kịch bản × mock và API thật). Luồng demo 6 bước chạy tự động bằng Playwright (WBS ${byNo('5.6').no}) ở cả hai chế độ, mỗi bước có kiểm tra nội dung; ` +
      `${PROTOTYPE.screenshots} ảnh màn hình trong báo cáo được chụp từ luồng này.`,
  ))
  out.push(ctx.para(
    `Kế hoạch giai đoạn 7 (${byNo('7.1').start} – ${byNo('7.4').end}): chạy lại toàn bộ test tự động (frontend, backend, contract) trên môi trường staging và trong CI, ` +
      'kiểm thử với thiết bị IoT/NFC và dịch vụ AI thật, kiểm thử hiệu năng bằng JMeter mô phỏng giờ cao điểm check-in, rà soát bảo mật và dữ liệu cá nhân, sau đó UAT với Ban tổ chức ' +
      'trên một sự kiện mẫu. Tiêu chí đạt UAT: không còn lỗi mức nghiêm trọng, toàn bộ test case ưu tiên cao đạt và khách hàng ký biên bản UAT.',
  ))

  out.push(ctx.h2('6.6. Cài đặt và triển khai (kế hoạch giai đoạn 8)'))
  out.push(ctx.para(
    'Hiện tại hệ thống chạy ở môi trường phát triển và demo: PostgreSQL bằng Docker Compose, API chạy bằng Maven Wrapper, web build bằng Vite (hướng dẫn trong 2.San_pham/README.md). ' +
      `Mô hình triển khai dự kiến (Hình ${ctx.ref('deployment')}): nginx (TLS, phục vụ bản build của Web SPA) và smart-event-api đóng gói Docker, chạy bằng Docker Compose trên máy chủ cloud, ` +
      'triển khai qua GitHub Actions; PostgreSQL dùng dịch vụ managed có sao lưu tự động. Tại địa điểm sự kiện, gateway IoT, bộ phát Wi-Fi, đầu đọc NFC, cảm biến và máy tính bảng check-in ' +
      `kết nối về cloud bằng HTTPS, có đường truyền 4G dự phòng. Việc triển khai được xếp gọn trong ${byNo('8.1').start} – ${byNo('8.3').end}, hoàn tất trước kỳ nghỉ Tết.`,
  ))
  out.push(ctx.landscape())
  out.push(ctx.figure(ctx.diagram('deployment'), 'Mô hình triển khai hệ thống (cloud và thiết bị tại địa điểm sự kiện)', { width: ctx.landscapeWidth - 1, maxHeight: 14.5, key: 'deployment' }))
  out.push(ctx.portrait())
  out.push(ctx.bullets(wbsInPhase(8).map((r) => `**${r.no} ${r.task}** (${memberShort(r.owner)}, ${r.start} – ${r.end}): ${r.detail}.`)))
  out.push(ctx.para('Phương án quay lui: giữ bản phát hành trước dạng image Docker có gắn phiên bản và bản sao lưu cơ sở dữ liệu ngay trước khi chuyển dữ liệu; nếu smoke test thất bại thì quay về bản cũ trong vòng 30 phút.'))

  out.push(ctx.h2('6.7. Đào tạo và chuyển giao công nghệ (kế hoạch giai đoạn 9)'))
  out.push(ctx.para(
    `Đào tạo và chuyển giao diễn ra sau Tết (${byNo('9.1').start} – ${byNo('9.3').end}), gồm ba nội dung: biên soạn tài liệu, đào tạo người dùng và chuyển giao kỹ thuật.`,
    { keepNext: true },
  ))
  out.push(ctx.table('Kế hoạch đào tạo và chuyển giao', [
    ['WBS', 'Nội dung', 'Đối tượng / sản phẩm', 'Phụ trách', 'Thời gian'],
    ...wbsInPhase(9).map((r) => [r.no, r.task, r.detail, memberShort(r.owner), `${r.start}\n${r.end}`]),
  ], { widths: [1.2, 3.6, 6.6, 2.2, 2.4], size: 10 }))
  out.push(ctx.para('Bộ tài liệu chuyển giao dự kiến:', { keepNext: true }))
  out.push(ctx.bullets([
    'Hướng dẫn sử dụng theo từng vai trò, câu hỏi thường gặp, quy trình xử lý sự cố tại cổng (mất mạng, vé lỗi, thiết bị hỏng).',
    'Tài liệu kiến trúc, ERD, đặc tả API (OpenAPI / Swagger UI), hướng dẫn cài đặt, sao lưu và khôi phục; README của frontend và backend đã có từ giai đoạn 6.',
    'Mã nguồn trên GitHub, tài khoản quản trị, danh mục thiết bị kèm cấu hình; mẫu biên bản bàn giao ở Phần IX.',
  ]))
  return out.join('')
}
