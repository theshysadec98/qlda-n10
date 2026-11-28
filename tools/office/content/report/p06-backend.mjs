// PHẦN VI (3/3, phần backend): 6.4.2 Backend đã lập trình (phân hệ và endpoint đọc từ mã nguồn, bảo mật, dữ liệu, chống tranh chấp,
// quy chuẩn code) và 6.4.3 trạng thái giai đoạn 6 (kế hoạch và thực tế từng hạng mục).
import { BACKEND, PROTOTYPE, PROJECT, DEMO } from '../project.mjs'
import { readEndpoints, wbsInPhase, memberShort, byNo, ACTUAL_LABEL, actualText } from './data.mjs'

/** Nội dung của từng package backend (khoá = tên package). */
const MODULE_INFO = {
  admin: 'Đăng nhập demo, người dùng, nhật ký thao tác',
  analytics: 'AI mô phỏng: dự báo, gợi ý phiên, phân bổ nhân sự, tóm tắt phản hồi, trợ lý',
  attendee: 'Người tham dự, lịch cá nhân, nhập danh sách',
  budget: 'Hạng mục ngân sách, khoản thu',
  checkin: 'Check-in bằng QR / mã / NFC (mô phỏng)',
  event: 'Sự kiện, mốc, công việc Kanban',
  feedback: 'Đánh giá, NPS',
  iot: 'Khu vực, thiết bị, số đo cảm biến (nhận từ bộ mô phỏng)',
  program: 'Phiên, phòng, diễn giả, trùng lịch',
  sponsor: 'Nhà tài trợ, gói tài trợ, quyền lợi, lượt ghé gian hàng',
  staff: 'Nhân sự, ca làm, sự cố',
  system: 'Nạp và đặt lại dữ liệu demo',
  ticketing: 'Loại vé, mã giảm giá, đơn hàng, vé',
  vendor: 'Nhà cung cấp, hợp đồng, giao hàng',
}

export default function backendSection(ctx) {
  const eps = readEndpoints()
  const total = eps.reduce((n, m) => n + m.endpoints.length, 0)
  if (total !== BACKEND.endpoints) throw new Error(`Số endpoint đọc được (${total}) khác BACKEND.endpoints (${BACKEND.endpoints})`)
  const out = []
  out.push(ctx.h3('6.4.2. Backend và kết nối frontend (hoàn thành sớm)'))
  out.push(ctx.para(
    `Backend được lập trình sớm hơn kế hoạch để giảm rủi ro cho giai đoạn tích hợp: base project backend có commit đầu tiên ngày ${BACKEND.firstCommit} (WBS ${byNo('1.3').no}); ` +
      `mã các phân hệ được làm thử từ ${BACKEND.prototypeFrom} song song với thiết kế và hoàn thiện sau khi thiết kế được duyệt (từ ${byNo('6.1').actualStart}). ` +
      `Backend nằm ở thư mục ${BACKEND.path}, viết bằng ${BACKEND.stack}, gồm **${BACKEND.modules} phân hệ** và **${BACKEND.endpoints} endpoint REST** (Bảng ${ctx.nt()}); ` +
      'hợp đồng API khớp 1–1 với interface API của frontend (cùng tên trường JSON, giá trị enum, thông báo lỗi tiếng Việt). Danh sách endpoint trong bảng được đọc trực tiếp ' +
      'từ mã nguồn controller khi sinh báo cáo; tài liệu đầy đủ tham số có trên Swagger UI.',
    { keepNext: true },
  ))
  const show = (list) => (list.length <= 4 ? list : [...list.slice(0, 4), '…']).join('\n')
  out.push(ctx.table('Phân hệ backend và endpoint REST (tiền tố /api/v1)', [
    ['Package', 'Nội dung', 'Số endpoint', 'Endpoint tiêu biểu'],
    ...eps.map((m) => [m.module, MODULE_INFO[m.module] ?? m.module, { text: String(m.endpoints.length), align: 'center' }, show(m.endpoints)]),
    [{ text: 'Tổng cộng', bold: true, span: 2, align: 'center' }, { text: String(total), align: 'center', bold: true }, ''],
  ], { widths: [2.2, 5.4, 1.8, 6.6], size: 9.5, keep: false }))
  out.push(ctx.para('**Mô hình bảo mật.**', { keepNext: true, indent: 0 }))
  out.push(ctx.bullets([
    'Đăng nhập demo theo tài khoản mẫu (không mật khẩu, đúng phạm vi bản demo) trả về JWT ký HS256, hạn 12 giờ; mọi endpoint khác cần header Bearer. Token hết hạn, sai chữ ký, sai thuật toán hoặc thiếu thông tin → 401.',
    'Quyền kiểm tra ở máy chủ theo cùng ma trận vai trò × phân hệ với frontend (một test so khớp hai bên); thiếu quyền → 403.',
    'Phạm vi dữ liệu: với nhà cung cấp, nhà tài trợ, người tham dự và nhân sự, tham số lọc theo đối tác bị ghi đè bằng id trong token; đọc bản ghi của người khác theo id → 404.',
    'Quyền riêng tư: Nhân sự (màn check-in) và Quản trị (phân tích) xem được email/điện thoại người tham dự vì giao diện cần; sẽ thu hẹp khi rà soát dữ liệu cá nhân (Luật BVDLCN 2025).',
    'Spring Security chỉ dùng requestMatchers hẹp; công khai duy nhất đăng nhập demo và kiểm tra sức khoẻ; khoá JWT của môi trường demo bắt buộc lấy từ biến môi trường.',
  ]))
  out.push(ctx.para(
    '**Dữ liệu và đồng bộ với frontend.** Schema tạo bằng Flyway; dữ liệu mẫu xuất từ chính bộ sinh dữ liệu của frontend nên hai chế độ có cùng tài khoản, cùng vé ' +
      `${DEMO.ticketCode}, mã ${DEMO.discountCode}. Khi nạp, mọi ngày giờ được dời theo ngày hiện tại để sự kiện "${DEMO.eventName}" luôn đang diễn ra; dữ liệu được nạp lại ` +
      'mỗi ngày và có thể đặt lại bằng một nút trên giao diện (Ban tổ chức, Quản trị).',
  ))
  out.push(ctx.para(
    '**Chống tranh chấp dữ liệu.** Các chỗ nhiều người cùng ghi được khoá dòng (PESSIMISTIC_WRITE) trong giao dịch: mua vé cuối cùng của một loại vé, dùng lượt cuối của mã giảm giá, ' +
      'hai cổng quét cùng một vé, cập nhật trạng thái giao hàng. Ràng buộc duy nhất ở cơ sở dữ liệu là lớp chặn cuối. Mỗi trường hợp có integration test chạy song song thật ' +
      '(ví dụ hai người mua vé cuối: đúng một người thành công, người kia nhận "Hết vé"; hai cổng quét cùng vé: đúng một lượt hợp lệ).',
  ))
  out.push(ctx.para('**Quy chuẩn mã nguồn backend** (áp dụng và kiểm tra tự động khi build):', { keepNext: true, indent: 0 }))
  out.push(ctx.bullets([
    'Định dạng bằng Spotless (palantir-java-format, bỏ import thừa, thứ tự import); bước kiểm tra Spotless chạy trong mvnw verify nên code sai định dạng không qua được build.',
    'Không chuỗi ma thuật trong logic: tên cột, trạng thái, thông báo nằm trong Constants hoặc enum của phân hệ; mọi phép tính ngày dùng DateRanges (giờ Việt Nam, khoảng nửa mở: gồm đầu, không gồm cuối).',
    'Truy vấn chỉ lấy cột cần (projection); không truy vấn trong vòng lặp (tìm theo lô rồi tra Map); kiểm tra dữ liệu ở biên (controller, Bean Validation), phân biệt null, rỗng và trắng.',
    'Inject qua constructor, không vòng phụ thuộc; DTO là record; class và method public có JavaDoc; mỗi test chia ba phần Given / When / Then.',
  ]))
  out.push(ctx.para(
    `**Kết nối frontend.** Frontend có thêm client HTTP cài đặt cùng interface API; đặt chế độ http khi build là chạy trên backend, giao diện không đổi. ` +
      `Contract test chạy cùng ${PROTOTYPE.contractScenarios} kịch bản trên bản mô phỏng và trên API thật (${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets}/${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets} đạt); ` +
      'kịch bản demo 6 bước chạy tự động trên backend thật không có lỗi. Hướng dẫn chạy toàn bộ hệ thống (cơ sở dữ liệu, API, web) nằm ở 2.San_pham/README.md.',
  ))

  out.push(ctx.h3('6.4.3. Trạng thái giai đoạn 6 tại ngày báo cáo'))
  const rows = wbsInPhase(6)
  const done = rows.filter((r) => r.status === 'Hoàn thành')
  const doing = rows.filter((r) => r.status === 'Đang làm')
  out.push(ctx.para(
    `Giai đoạn 6 (kế hoạch ${byNo('6.1').start} – ${byNo('6.12').end}) có ${rows.length} hạng mục; ${done.length} hạng mục đã hoàn thành sớm (${done.map((r) => r.no).join(', ')}). ` +
      `${doing.length} hạng mục đang làm (${doing.map((r) => r.no).join(', ')}): mã đã chạy được (contract test và kịch bản demo trên backend đều đạt) nhưng chưa đủ thời gian rà soát và nghiệm thu nội bộ của hạng mục, ` +
      'vì mỗi hạng mục chỉ được bắt đầu sau khi đầu vào của nó (thiết kế, API contract) được duyệt và không thành viên nào làm quá hai hạng mục cùng lúc. ' +
      `${rows.length - done.length - doing.length} hạng mục còn lại vẫn là kế hoạch: đặt mua và tích hợp thiết bị IoT/NFC thật, tích hợp AI thật và cổng thanh toán, hoàn thiện giao diện theo ` +
      `phản hồi khách hàng và hoạt động giám sát của giai đoạn. Bảng ${ctx.nt()} ghi cả ngày kế hoạch và tiến độ thực tế ghi nhận.`,
    { keepNext: true },
  ))
  out.push(ctx.table(`Giai đoạn 6: hạng mục, ngày kế hoạch, ${ACTUAL_LABEL.toLowerCase()} và trạng thái`, [
    ['WBS', 'Hạng mục', 'Phụ trách', 'Kế hoạch', ACTUAL_LABEL, 'Trạng thái'],
    ...rows.map((r) => [r.no, `${r.task}: ${r.detail}`, memberShort(r.owner), `${r.start}\n${r.end}`, r.actual ? actualText(r).replace(' – ', '\n') : '—',
      { text: r.status, align: 'center', shade: r.status === 'Hoàn thành' ? 'E2EFDA' : r.status === 'Đang làm' ? 'FFF2CC' : undefined }]),
  ], { widths: [1.1, 7.6, 1.9, 2.1, 2.1, 1.8], size: 9, keep: false }))
  return out.join('')
}
