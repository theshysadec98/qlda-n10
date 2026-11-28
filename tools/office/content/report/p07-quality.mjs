// PHẦN VII (phụ): mẫu phiếu yêu cầu thay đổi (đi kèm kiểm soát thay đổi) và 7.4 Kế hoạch quản lý chất lượng.
import { PROJECT, PROTOTYPE, BACKEND, WBS, MEMBERS, evm } from '../project.mjs'
import { DONE_ROWS, byNo } from './data.mjs'

/** Quy trình và mẫu phiếu yêu cầu thay đổi. */
export function changeRequest(ctx) {
  const pm = MEMBERS.find((m) => m.role === 'PM')
  const lead = MEMBERS.find((m) => m.role.startsWith('Tech Lead'))
  return (
    ctx.para(
      `Quy trình thay đổi: tiếp nhận yêu cầu → đánh giá ảnh hưởng tới phạm vi, tiến độ, chi phí và rủi ro trong 2 ngày làm việc → hội đồng thay đổi (PM ${pm.name}, ` +
        `Tech Lead ${lead.name} và đại diện khách hàng) quyết định → cập nhật WBS, dự toán, sổ rủi ro và thông báo cho nhóm. Mẫu phiếu ở Bảng ${ctx.nt()}.`,
      { keepNext: true },
    ) +
    ctx.table('Mẫu phiếu yêu cầu thay đổi', [
      ['Mục', 'Nội dung'],
      ...[
        ['Mã phiếu / ngày đề xuất', 'CR-…… / ……'],
        ['Người đề xuất, đơn vị', ''],
        ['Nội dung thay đổi', ''],
        ['Lý do, lợi ích', ''],
        ['Ảnh hưởng phạm vi / tiến độ (ngày) / chi phí (VND)', ''],
        ['Rủi ro mới hoặc thay đổi', ''],
        ['Hạng mục WBS bị ảnh hưởng', ''],
        ['Quyết định', '☐ Chấp thuận   ☐ Từ chối   ☐ Hoãn'],
        ['Chữ ký', `PM: ……………   Khách hàng (${PROJECT.client}): ……………`],
      ].map(([k, v]) => [{ text: k, bold: true }, v]),
    ], { widths: [6.0, 10.0], size: 10.5 })
  )
}

/** 7.4 Kế hoạch quản lý chất lượng: tiêu chuẩn, Definition of Done, chỉ số đo. */
export function qualityPlan(ctx) {
  const done = DONE_ROWS
  const e = evm()
  const ratio = (x) => x.toFixed(2).replace('.', ',')
  return (
    ctx.h2('7.4. Kế hoạch quản lý chất lượng') +
    ctx.para('Chất lượng được bảo đảm bằng tiêu chuẩn chung cho cả tài liệu và mã nguồn, một định nghĩa "hoàn thành" thống nhất và các chỉ số đo được theo dõi hằng tuần.') +
    ctx.para('**Tiêu chuẩn áp dụng:**', { keepNext: true, indent: 0 }) +
    ctx.bullets([
      'Mã nguồn frontend: TypeScript chế độ strict, không dùng kiểu any; mỗi file khoảng 250 dòng trở xuống, một trách nhiệm; trang chỉ ghép component, quy tắc nghiệp vụ nằm ở hàm thuần có unit test.',
      'Mã nguồn backend: định dạng Spotless; không chuỗi ma thuật (Constants, enum); ngày giờ qua DateRanges; truy vấn có projection, không truy vấn trong vòng lặp; inject qua constructor, không vòng phụ thuộc; JavaDoc cho API public; test theo Given / When / Then.',
      'Giao diện: chỉ tiếng Việt, tiền theo VND, ngày theo dd/MM/yyyy; mọi trang có trạng thái rỗng, đang tải và lỗi; tính năng mô phỏng gắn nhãn "Mô phỏng".',
      'Tài liệu: mọi con số, mốc thời gian và tên người lấy từ một nguồn nội dung duy nhất, có bộ kiểm tra tự động phát hiện sai lệch giữa báo cáo, bảng phân công, slide và biên bản.',
    ]) +
    ctx.para('**Định nghĩa hoàn thành (Definition of Done) của một hạng mục WBS:**', { keepNext: true, indent: 0 }) +
    ctx.bullets([
      'Sản phẩm được người review (khác người thực hiện) chấp nhận vào ngày review trong WBS.',
      'Với mã nguồn: toàn bộ test tự động đạt; frontend: kiểm tra kiểu TypeScript và lint không còn lỗi; backend: mvnw verify đạt (unit, integration test và Spotless).',
      'Chức năng chạy được trong kịch bản demo 6 bước (khi liên quan) và đã cập nhật tài liệu tương ứng.',
    ]) +
    ctx.para(`Các chỉ số chất lượng và kết quả tại ngày ${PROJECT.reportDate} được tổng hợp ở Bảng ${ctx.nt()}.`, { keepNext: true }) +
    ctx.table('Chỉ số chất lượng', [
      ['Chỉ số', 'Mục tiêu', `Kết quả tại ${PROJECT.reportDate}`],
      ['Tỉ lệ test tự động đạt', '100%', `100% (frontend hơn ${PROTOTYPE.testsAtLeast} test; backend hơn ${BACKEND.unitTestsAtLeast} unit và hơn ${BACKEND.itTestsAtLeast} integration test; contract ${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets}/${PROTOTYPE.contractScenarios * PROTOTYPE.contractTargets})`],
      ['Lỗi kiểm tra kiểu / lint / định dạng (Spotless)', '0', '0'],
      ['Hạng mục WBS có review trước khi đóng', '100%', `${done.length}/${done.length}`],
      ['Hạng mục WBS trễ hạn', '0', `0/${WBS.length}`],
      ['SPI, CPI', '≥ 0,95', `${ratio(e.SPI)}; ${ratio(e.CPI)}`],
      ['Lỗi mức nghiêm trọng còn mở khi UAT', '0', `Đo từ giai đoạn 7 (${byNo('7.1').start})`],
      ['Thời gian check-in trung bình khi kiểm thử tải', 'Theo mục tiêu SMART (Phần II)', `Đo ở WBS ${byNo('7.2').no}`],
    ], { widths: [6.0, 4.0, 6.0], size: 10.5 })
  )
}
