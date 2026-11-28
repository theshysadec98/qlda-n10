// PHẦN II: Giới thiệu tổng quan về dự án — tên, mục đích, mục tiêu SMART, phạm vi, quy mô, các bên liên quan.
import { PROJECT, OBJECTIVES, STAKEHOLDERS, ROLES, MODULES, MODULE_CLUSTERS, ADMIN_MODULE, DEMO, WBS, MEMBERS, BUDGET, budgetTotal, KPI } from '../project.mjs'
import { formatVnd } from '../../lib/format.mjs'
import { byNo, REAL_PHASES } from './data.mjs'

const qtyOf = (re) => {
  const l = BUDGET.lines.find((x) => re.test(x.item))
  if (!l) throw new Error(`Không có dòng dự toán ${re}`)
  return l.qty
}

export default function partII(ctx) {
  const uat = byNo('7.4')
  const golive = byNo('8.3')
  const accept = byNo('10.1')
  const srs = byNo('2.5')
  // Chỉ số đo và thời hạn cho từng mục tiêu (cùng thứ tự OBJECTIVES).
  const smart = [
    [`100% nghiệp vụ trong phạm vi (${MODULES.length} phân hệ) chạy trên hệ thống, không còn bảng tính song song khi UAT`, `${uat.end} (UAT)`],
    [`Thời gian check-in trung bình < ${KPI.checkinSeconds} giây/khách; 0 trường hợp vé được dùng hai lần trong UAT`, `${uat.end} (UAT)`],
    [`Số check-in và mật độ khu cập nhật trên màn hình trong vài giây; cảnh báo khi khu đạt ${KPI.overloadPct}% sức chứa`, `${golive.end} (vận hành)`],
    ['Báo cáo thu chi theo hạng mục cập nhật ngay khi nhập; cảnh báo tự động khi thực chi vượt dự toán', `${uat.end} (UAT)`],
    ['Nhà tài trợ và nhà cung cấp tự tra cứu quyền lợi, hợp đồng, lịch giao hàng trên cổng riêng', `${accept.end} (nghiệm thu)`],
    ['Có dự báo lượng khách, gợi ý điều phối nhân sự, tóm tắt phản hồi; Ban tổ chức là người quyết định', `${accept.end} (nghiệm thu)`],
  ]
  if (smart.length !== OBJECTIVES.length) throw new Error('Số chỉ số SMART phải bằng số mục tiêu')
  const label = (k) => MODULES.find((m) => m.key === k).label
  const out = []

  out.push(ctx.h1('PHẦN II: GIỚI THIỆU TỔNG QUAN VỀ DỰ ÁN'))
  out.push(ctx.h2('2.1. Tên dự án'))
  out.push(ctx.para(
    `Tên dự án: **${PROJECT.name}** (gọi tắt là ${PROJECT.shortName}). Dự án được xây dựng theo kịch bản một hợp đồng phần mềm thương mại: ` +
      `khách hàng (giả định) là **${PROJECT.client}**, đơn vị chuyên tổ chức hội nghị, hội thảo, lễ hội và triển lãm; đội dự án là ${MEMBERS.length} thành viên ${PROJECT.team}. ` +
      `Dự án kéo dài ${PROJECT.durationWeeks} tuần, từ ${PROJECT.start} đến ${PROJECT.end}. Báo cáo này phản ánh tình trạng dự án tại ngày **${PROJECT.reportDate}**, ` +
      `ngày kết thúc giai đoạn prototype. Sự kiện mẫu dùng xuyên suốt khi phân tích, thiết kế và demo là **${DEMO.eventName}**, tổ chức tại ${DEMO.venue}.`,
  ))
  out.push(ctx.h2('2.2. Mục đích và mục tiêu của dự án'))
  out.push(ctx.para(`**Mục đích.** ${PROJECT.summary.charAt(0).toUpperCase()}${PROJECT.summary.slice(1)}`))
  out.push(ctx.para(
    'Hiện nay khách hàng quản lý mỗi sự kiện bằng nhiều bảng tính, nhóm chat và giấy tờ rời rạc: danh sách khách nằm ở một nơi, vé ở một nơi khác, ' +
      'nhân sự soát vé dò tên trên giấy, ngân sách chỉ được tổng hợp sau sự kiện. Hậu quả là ùn tắc tại cổng vào giờ cao điểm, khó phát hiện vé dùng lại, ' +
      'không biết khu nào đang quá đông và không kiểm soát được chi phí. Hệ thống SmartEvent gom các nghiệp vụ này về một nơi và bổ sung dữ liệu thời gian thực ' +
      'từ thiết bị IoT/NFC cùng gợi ý từ AI.',
  ))
  out.push(ctx.para(`**Mục tiêu.** Các mục tiêu được viết theo tiêu chí SMART (cụ thể, đo được, khả thi, phù hợp, có thời hạn) như Bảng ${ctx.nt()}.`, { keepNext: true }))
  out.push(ctx.table('Mục tiêu dự án theo tiêu chí SMART', [
    ['STT', 'Mục tiêu', 'Chỉ số đo lường', 'Thời hạn'],
    ...OBJECTIVES.map((o, i) => [{ text: String(i + 1), align: 'center' }, o, smart[i][0], smart[i][1]]),
  ], { widths: [1.1, 6.4, 5.6, 2.9], size: 10.5 }))

  out.push(ctx.h2('2.3. Phạm vi và quy mô của dự án'))
  out.push(ctx.h3('2.3.1. Người dùng (6 vai trò)'))
  out.push(ctx.para(
    `Hệ thống phục vụ ${ROLES.length} vai trò. Mỗi vai trò thấy menu, trang và nút thao tác khác nhau theo một ma trận phân quyền duy nhất ` +
      `(xem mục 6.2). Diễn giả không phải là người dùng đăng nhập mà là dữ liệu trong phân hệ Chương trình.`,
  ))
  out.push(ctx.table('Các vai trò người dùng của hệ thống', [
    ['Vai trò', 'Mã', 'Chức năng chính'],
    ...ROLES.map((r) => [r.label, r.key, r.description]),
  ], { widths: [3.4, 2.2, 10.4], size: 10.5 }))
  out.push(ctx.h3(`2.3.2. Chức năng (${MODULES.length} phân hệ nghiệp vụ và phân hệ Quản trị)`))
  out.push(ctx.para(
    `Phạm vi chức năng gồm ${MODULES.length} phân hệ nghiệp vụ, nhóm thành ${MODULE_CLUSTERS.length} cụm: ` +
      MODULE_CLUSTERS.map((c) => `${c.label} (${c.modules.map(label).join(', ')})`).join('; ') +
      `. Ngoài ra có phân hệ ${ADMIN_MODULE.label} dành cho quản trị hệ thống. Phạm vi này được khách hàng xác nhận cùng tài liệu SRS ngày ${srs.end}.`,
  ))
  out.push(ctx.table('Các phân hệ chức năng của hệ thống', [
    ['STT', 'Phân hệ', 'Chức năng chính'],
    ...[...MODULES, ADMIN_MODULE].map((m, i) => [{ text: i < MODULES.length ? String(i + 1) : '—', align: 'center' }, m.label, m.description]),
  ], { widths: [1.1, 3.9, 11.0], size: 10.5 }))
  out.push(ctx.h3('2.3.3. Ngoài phạm vi'))
  out.push(ctx.bullets([
    'Ứng dụng di động cài đặt (native app); người dùng truy cập bằng trình duyệt trên máy tính và điện thoại.',
    'Bán vé qua đại lý bên thứ ba, xuất hoá đơn điện tử và kế toán tổng hợp của khách hàng.',
    'Nhận diện khuôn mặt tại cổng và livestream sự kiện trực tuyến (đề xuất ở hướng mở rộng, Phần X).',
    'Tự sản xuất thiết bị phần cứng: dự án mua thiết bị IoT/NFC thương mại và tích hợp qua MQTT.',
    'Giao diện đa ngôn ngữ: phiên bản đầu chỉ có tiếng Việt.',
  ]))
  out.push(ctx.h3('2.3.4. Quy mô'))
  out.push(ctx.bullets([
    `Thời gian: ${PROJECT.durationWeeks} tuần, ${REAL_PHASES.length} giai đoạn, ${WBS.length} hạng mục WBS; nhân lực ${MEMBERS.length} người.`,
    `Tổng dự toán: **${formatVnd(budgetTotal())}** (đã gồm dự phòng ${BUDGET.contingencyPct}%, chi tiết ở Phần IV).`,
    `Thiết bị hiện trường: ${qtyOf(/Đầu đọc NFC/)} đầu đọc NFC, ${qtyOf(/Cảm biến đếm người/)} cảm biến đếm người, ${qtyOf(/Beacon/)} beacon BLE, ` +
      `${qtyOf(/Thẻ NFC/)} thẻ NFC, ${qtyOf(/Máy tính bảng/)} máy tính bảng check-in.`,
    `Quy mô sự kiện dùng để kiểm thử chấp nhận: một sự kiện mẫu khoảng ${KPI.uatGuests} khách (WBS ${uat.no}); hệ thống thiết kế để mở rộng theo chiều ngang cho sự kiện vài nghìn khách.`,
  ]))
  out.push(ctx.h2('2.4. Các đơn vị có liên quan đến dự án'))
  out.push(ctx.para(`Bảng ${ctx.nt()} liệt kê các bên liên quan, vai trò và mức độ tham gia của từng bên trong vòng đời dự án.`, { keepNext: true }))
  out.push(ctx.table('Các bên liên quan của dự án', [
    ['STT', 'Đơn vị / nhóm', 'Vai trò và mức độ tham gia'],
    ...STAKEHOLDERS.map((s, i) => [{ text: String(i + 1), align: 'center' }, s.name, s.role]),
  ], { widths: [1.1, 6.0, 8.9], size: 10.5 }))
  return out.join('')
}
