// PHẦN IX: Sản phẩm nộp — danh mục theo template kèm trạng thái và đường dẫn; mẫu biên bản bàn giao và nghiệm thu (dùng ở giai đoạn 9–10).
import path from 'node:path'
import { PROJECT, PROTOTYPE, BACKEND, MEETINGS, MEMBERS, MODULES } from '../project.mjs'
import { TARGETS, ROOT } from '../../lib/paths.mjs'
import { byNo } from './data.mjs'

const rel = (k) => path.relative(ROOT, TARGETS[k]).split(path.sep).join('/')

export default function partIX(ctx) {
  const done = 'Hoàn thành'
  const items = [
    ['Báo cáo dự án', done, rel('report')],
    ['Slide thuyết trình', done, rel('slides')],
    ['Căn cứ pháp lý, tài liệu liên quan đến dự án', 'Kèm trong báo cáo', 'Phần II (các bên liên quan), Phần VIII (R09 – Luật Bảo vệ dữ liệu cá nhân)'],
    ['Kế hoạch của dự án', done, `Phần III; WBS đầy đủ: ${rel('xlsx')}`],
    ['Tài liệu khảo sát thu thập thông tin', done, 'Mục 6.1 của báo cáo'],
    ['Tài liệu phân tích', done, 'Mục 6.2: biểu đồ use case, đặc tả, ma trận phân quyền'],
    ['Tài liệu thiết kế', done, 'Mục 6.3: kiến trúc, ERD, luồng check-in, giao diện'],
    ['Code lập trình (kịch bản chạy thử chương trình)', `${done} (frontend và backend); tích hợp thiết bị và AI thật: kế hoạch`, `${PROTOTYPE.path}; ${BACKEND.path}; hướng dẫn chạy và kịch bản demo 6 bước trong 2.San_pham/README.md`],
    ['Kiểm thử phần mềm (kịch bản kiểm thử)', `${done} (frontend, backend, contract test)`, `Mục 6.5; hơn ${PROTOTYPE.testsAtLeast} test frontend, hơn ${BACKEND.unitTestsAtLeast + BACKEND.itTestsAtLeast} test backend`],
    ['Tài liệu đào tạo và chuyển giao công nghệ', `Kế hoạch (từ ${byNo('9.1').start})`, 'Mục 6.7'],
    ['Các rủi ro của dự án', done, 'Phần VIII'],
    ['Nhật ký thi công và giám sát thi công', done, 'Phần VII'],
    ['Biên bản làm việc', `${done} (biên bản lần 1, 2, 3)`, `${rel('minutes')}; ${rel('minutes2')}; ${rel('minutes3')}`],
    ['Tờ trình, quyết định', 'Không phát sinh', 'Dự án với khách hàng giả định, không có tờ trình nội bộ'],
    ['Thương thảo hợp đồng; hợp đồng; nghiệm thu hợp đồng', `Kế hoạch (nghiệm thu ${byNo('10.1').end})`, 'Mẫu biên bản nghiệm thu ở mục 9.2'],
    ['Các biên bản bàn giao và nghiệm thu', `Kế hoạch (bàn giao ${byNo('9.3').end})`, 'Mẫu biên bản ở mục 9.2'],
    ['Video thử nghiệm phần mềm của nhóm', done, 'Link video: [cần điền]'],
  ]
  const out = []
  out.push(ctx.h1('PHẦN IX: SẢN PHẨM NỘP'))
  out.push(ctx.h2('9.1. Danh mục sản phẩm nộp'))
  out.push(ctx.para(
    `Bảng ${ctx.nt()} liệt kê các sản phẩm nộp kèm báo cáo tại ngày ${PROJECT.reportDate}, theo đúng danh mục của đề bài. Đường dẫn tính từ thư mục gốc của bài nộp. ` +
      'Các sản phẩm thuộc giai đoạn sau ngày báo cáo được ghi rõ là kế hoạch và có mẫu biên bản để sử dụng khi thực hiện.',
    { keepNext: true },
  ))
  out.push(ctx.table('Danh mục sản phẩm nộp', [
    ['STT', 'Sản phẩm', 'Trạng thái', 'Đường dẫn / vị trí'],
    ...items.map(([name, status, where], i) => [{ text: String(i + 1), align: 'center' }, name, { text: status, shade: status.startsWith(done) ? 'E2EFDA' : undefined }, where]),
  ], { widths: [1.1, 5.2, 3.6, 6.1], size: 10 }))
  out.push(ctx.para(
    `Có hai cách chạy: chỉ frontend với dữ liệu mô phỏng (npm install rồi npm run dev trong ${PROTOTYPE.path}), hoặc toàn bộ hệ thống gồm PostgreSQL (Docker Compose), backend ` +
      `(${BACKEND.path}, JDK 21) và frontend ở chế độ http theo 2.San_pham/README.md. Trang đăng nhập có 6 thẻ vai trò để vào thẳng ứng dụng mà không cần mật khẩu. ` +
      'Video thử nghiệm quay theo kịch bản demo 6 bước, trình bày đủ các vai trò.',
  ))

  out.push(ctx.h2('9.2. Mẫu biên bản bàn giao và nghiệm thu'))
  out.push(ctx.para(
    `Hai mẫu dưới đây được chuẩn bị sẵn để dùng ở hạng mục ${byNo('9.3').no} (chuyển giao kỹ thuật) và ${byNo('10.1').no} (nghiệm thu với khách hàng). ` +
      'Các ô kết quả để trống, được điền khi thực hiện.',
  ))
  out.push(ctx.table('Mẫu biên bản bàn giao hệ thống', [
    ['STT', 'Hạng mục bàn giao', 'Số lượng', 'Tình trạng', 'Ghi chú'],
    ...['Mã nguồn (repository GitHub) và tài liệu kiến trúc', 'Tài khoản quản trị hệ thống, thông tin hạ tầng cloud', 'Thiết bị IoT/NFC đã lắp đặt kèm danh mục cấu hình',
      'Tài liệu hướng dẫn sử dụng theo vai trò', 'Tài liệu vận hành: sao lưu, khôi phục, xử lý sự cố']
      .map((t, i) => [{ text: String(i + 1), align: 'center' }, t, '', '', '']),
    [{ text: `Đại diện bên giao (${PROJECT.team}): ……………`, span: 3 }, { text: 'Đại diện bên nhận (khách hàng): ……………', span: 2 }],
  ], { widths: [1.1, 7.3, 2.0, 2.6, 3.0], size: 10 }))
  out.push(ctx.table('Mẫu biên bản nghiệm thu', [
    ['STT', 'Tiêu chí nghiệm thu', 'Căn cứ', 'Đạt / Không đạt'],
    ...[
      [`Đủ ${MODULES.length} phân hệ và phân hệ Quản trị hoạt động theo SRS`, 'SRS v1, đặc tả use case'],
      ['Check-in QR/NFC đạt thời gian mục tiêu, không chấp nhận vé dùng lại', 'Biên bản UAT, kết quả JMeter'],
      ['Phân quyền đúng ma trận, không lộ dữ liệu giữa vai trò', 'Bộ test case phân quyền'],
      ['Không còn lỗi mức nghiêm trọng tồn đọng', 'Báo cáo kiểm thử giai đoạn 7'],
      ['Đã đào tạo người dùng và bàn giao tài liệu', 'Danh sách học viên, biên bản bàn giao'],
    ].map(([c, b], i) => [{ text: String(i + 1), align: 'center' }, c, b, '']),
    [{ text: `Đại diện ${PROJECT.team}: ${MEMBERS.find((m) => m.role === 'PM').name} (PM)`, span: 2 }, { text: `Đại diện ${PROJECT.client}: ……………`, span: 2 }],
  ], { widths: [1.1, 7.6, 4.6, 2.7], size: 10 }))
  return out.join('')
}
