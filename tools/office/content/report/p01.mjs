// PHẦN I: Giới thiệu chung về nhóm — thành viên, phân công, đánh giá tham gia, quá trình họp.
import { PROJECT, MEMBERS, WBS, MEETINGS, LATER_MEETINGS } from '../project.mjs'
import { wbsOf, REAL_PHASES, lowerFirst } from './data.mjs'

export default function partI(ctx) {
  const m1 = MEETINGS[0]
  const pm = MEMBERS.find((m) => m.role === 'PM')
  const out = []

  out.push(ctx.h1('PHẦN I: GIỚI THIỆU CHUNG VỀ NHÓM'))
  out.push(ctx.h2(`1.1. Các thành viên ${PROJECT.team}`))
  out.push(ctx.para(
    `${PROJECT.team} gồm ${MEMBERS.length} thành viên, cùng thực hiện dự án **${PROJECT.name}** trong khuôn khổ học phần ${PROJECT.course}. ` +
      'Nhóm tổ chức như một đội dự án phần mềm thu nhỏ: có quản lý dự án, phân tích nghiệp vụ kiêm thiết kế giao diện, lập trình frontend, ' +
      'trưởng nhóm kỹ thuật kiêm lập trình backend, kỹ sư cơ sở dữ liệu và kỹ sư kiểm thử. Vai trò của từng người được thống nhất tại buổi họp ' +
      `khởi động ngày ${m1.date} và giữ nguyên trong suốt dự án (Bảng ${ctx.nt()}).`,
  ))
  out.push(ctx.table(`Danh sách thành viên ${PROJECT.team} và vai trò trong dự án`, [
    ['STT', 'Họ và tên', 'Vai trò', 'Nhiệm vụ chính'],
    ...MEMBERS.map((m, i) => [String(i + 1), m.name, m.role, m.duties]),
  ], { widths: [1.1, 3.4, 3.0, 8.5], align: ['center'] }))

  out.push(ctx.h2('1.2. Phân công các thành viên'))
  out.push(ctx.para(
    `Công việc được phân rã theo cấu trúc phân chia công việc (WBS) gồm ${WBS.length} hạng mục, chia vào ${REAL_PHASES.length} giai đoạn. ` +
      'Mỗi hạng mục có đúng một người thực hiện và một người review khác người thực hiện, có ngày bắt đầu, ngày review và ngày kết thúc. ' +
      `Bảng ${ctx.nt()} tóm tắt khối lượng của từng thành viên: số hạng mục phụ trách, số hạng mục đã hoàn thành tại ngày ${PROJECT.reportDate} (kể cả hạng mục giai đoạn 6 làm sớm) ` +
      'và số hạng mục còn ở dạng kế hoạch. Bảng WBS đầy đủ nằm trong file **Nhom_10_Phan_cong.xlsx** nộp kèm.',
  ))
  out.push(ctx.table('Tóm tắt khối lượng công việc theo thành viên (theo WBS)', [
    ['Thành viên', 'Số hạng mục', 'Đã hoàn thành', 'Kế hoạch', 'Hạng mục tiêu biểu'],
    ...MEMBERS.map((m) => {
      const rows = wbsOf(m.name)
      const finished = rows.filter((r) => r.status === 'Hoàn thành')
      return [
        `${m.name}\n(${m.role})`,
        { text: String(rows.length), align: 'center' },
        { text: String(finished.length), align: 'center' },
        { text: String(rows.length - finished.length), align: 'center' },
        finished.map((r) => `${r.no} ${r.task}`).join('\n'),
      ]
    }),
  ], { widths: [3.6, 1.6, 1.8, 1.6, 7.4], size: 10.5 }))
  out.push(ctx.para(
    `Nguyên tắc phân công: người có chuyên môn chính nhận hạng mục cốt lõi của mình, người review được chọn từ mảng liền kề để kiểm tra chéo ` +
      `(ví dụ thiết kế cơ sở dữ liệu do Tech Lead review, đặc tả check-in do BA và Tech Lead cùng rà soát). ${pm.name} giữ vai trò thư ký cuộc họp, ` +
      'cập nhật trạng thái công việc hằng ngày và chốt tiến độ vào cuối mỗi tuần.',
  ))
  out.push(ctx.h3('1.2.1. Thành viên tham gia tích cực (đề xuất cộng điểm)'))
  out.push(ctx.para(
    'Đề xuất cộng điểm được nhóm thống nhất dựa trên số hạng mục hoàn thành đúng hạn, chất lượng sản phẩm qua review và mức độ tham gia các buổi họp. ' +
      'Danh sách thành viên đề xuất cộng điểm: [cần điền].',
  ))
  out.push(ctx.h3('1.2.2. Thành viên không tham gia'))
  out.push(ctx.para(
    'Căn cứ xác định: vắng mặt ở các buổi họp theo biên bản và không nộp sản phẩm của hạng mục được phân công theo WBS. ' +
      'Danh sách thành viên không tham gia (nếu có): [cần điền].',
  ))

  const m2 = MEETINGS[1]
  out.push(ctx.h2('1.3. Quá trình họp và làm việc của các thành viên trong nhóm'))
  out.push(ctx.para(
    `Tính đến ngày ${PROJECT.reportDate}, nhóm đã tổ chức **${MEETINGS.length} buổi họp**. Buổi họp lần 1 (họp khởi động) diễn ra lúc ${m1.time}, ` +
      `${m1.weekday} ngày ${m1.date}, hình thức ${lowerFirst(m1.form)}; tình trạng tham dự ${m1.attendance} thành viên ` +
      `(thành viên tham dự: ${m1.participants}); thư ký: ${m1.secretary}; biên bản nộp kèm hồ sơ. Buổi họp lần 2 diễn ra ${m2.date} để ${lowerFirst(m2.purpose)} ` +
      `(hạn giai đoạn 1: ${m1.phase1Deadline}); hình thức, thành phần và nội dung chi tiết: ${m2.participants}; biên bản: ${lowerFirst(m2.minutes)}. ` +
      `Các buổi họp tiếp theo: ${LATER_MEETINGS}. ` +
      'Trong giai đoạn 1–5, nhóm họp theo mốc (khởi động, rà soát giai đoạn); giữa các buổi họp, nhóm trao đổi hằng ngày qua nhóm chat, theo dõi công việc ' +
      'trên công cụ quản lý công việc và review mã nguồn qua pull request trên GitHub. Từ giai đoạn 6, nhóm chuyển sang họp tuần cố định (mục 5.4).',
  ))
  out.push(ctx.table('Tổng hợp các buổi họp của nhóm', [
    ['Lần', 'Thời gian', 'Hình thức', 'Tham dự', 'Nội dung chính', 'Hồ sơ'],
    [{ text: String(m1.no), align: 'center' }, `${m1.time}\n${m1.date}`, m1.form, { text: m1.attendance, align: 'center' }, m1.agenda.join('\n'), 'Biên bản họp lần 1 (nộp kèm)'],
    [{ text: String(m2.no), align: 'center' }, `${m2.date.charAt(0).toUpperCase()}${m2.date.slice(1)}\n${m2.time}`, m2.form, { text: m2.attendance, align: 'center' }, m2.agenda.join('\n'), `Biên bản: ${lowerFirst(m2.minutes)}`],
    [{ text: 'Sau đó', align: 'center' }, { text: `Các buổi họp tiếp theo: ${LATER_MEETINGS}`, span: 5 }],
  ], { widths: [1.5, 2.8, 2.6, 1.7, 5.0, 2.4], size: 10.5 }))
  out.push(ctx.para('Kết luận chính của buổi họp lần 1:', { indent: 567, keepNext: true }))
  out.push(ctx.bullets(m1.conclusions))
  out.push(ctx.para('Một số hình ảnh trong buổi họp được nhóm bổ sung dưới đây.', { keepNext: true }))
  out.push(ctx.figurePlaceholder(`Ảnh chụp màn hình buổi họp trực tuyến lần 1 (${m1.date})`))
  return out.join('')
}
