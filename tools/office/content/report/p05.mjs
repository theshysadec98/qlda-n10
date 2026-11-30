// PHẦN V: Quản lý nguồn nhân lực — danh sách nhân sự, thông tin và trách nhiệm, ma trận RACI theo giai đoạn, kế hoạch giao tiếp.
import { MEMBERS, BUDGET, WBS, MEETINGS, PHASES } from '../project.mjs'
import { formatVnd } from '../../lib/format.mjs'
import { REAL_PHASES, wbsOf, raciOf } from './data.mjs'

// Kỹ năng yêu cầu và người dự phòng (pair) theo vai trò — dùng cho phương án R03 (thành viên vắng dài ngày).
const PROFILE = {
  'PM': { skills: 'Lập kế hoạch, quản lý phạm vi/tiến độ/chi phí, quản lý rủi ro, giao tiếp với khách hàng; công cụ Jira/Notion, Excel', backup: 'BA & UI/UX Designer' },
  'BA & UI/UX Designer': { skills: 'Phỏng vấn, viết SRS và đặc tả use case, mô hình hoá nghiệp vụ; Figma, thiết kế UI/UX', backup: 'PM' },
  'Frontend Developer': { skills: 'React, TypeScript, Tailwind CSS, TanStack Query, kiểm thử giao diện (Vitest, Testing Library)', backup: 'Tech Lead / Backend Engineer' },
  'Tech Lead / Backend Engineer': { skills: 'Kiến trúc hệ thống, Java 21 + Spring Boot, Spring Security/JWT, Docker, CI/CD, review mã nguồn; MQTT/WebSocket cho giai đoạn tích hợp thiết bị', backup: 'Backend & Database Engineer' },
  'Backend & Database Engineer': { skills: 'PostgreSQL, thiết kế ERD, Flyway, Spring Data JPA, tối ưu truy vấn, xây dựng REST API', backup: 'Tech Lead / Backend Engineer' },
  'QA / Tester Engineer': { skills: 'Lập kế hoạch và thiết kế test case, JUnit/integration test API, contract test, JMeter, Playwright, giả lập dữ liệu', backup: 'BA & UI/UX Designer' },
}

const backupOf = (p) => MEMBERS.find((m) => m.role === p.backup)?.name ?? (() => { throw new Error(`Không có vai trò ${p.backup}`) })()

export default function partV(ctx) {
  const pm = MEMBERS.find((m) => m.role === 'PM')
  const rate = (m) => BUDGET.lines.find((l) => l.group === 'Nhân công' && l.item.endsWith(m.name))?.unitPrice
  const out = []

  out.push(ctx.h1('PHẦN V: QUẢN LÝ NGUỒN NHÂN LỰC'))
  out.push(ctx.h2('5.1. Lập danh sách nhân sự tham gia dự án'))
  out.push(ctx.para(
    `Đội dự án gồm ${MEMBERS.length} nhân sự toàn thời gian trong suốt dự án, không thuê thêm nhân sự ngoài. Mỗi nhân sự có một người dự phòng ` +
      'nắm được công việc của mình để giảm rủi ro khi vắng mặt dài ngày. Đơn giá nhân công dùng để lập dự toán ở Phần IV được ghi kèm.',
  ))
  out.push(ctx.table('Danh sách nhân sự tham gia dự án', [
    ['STT', 'Họ và tên', 'Vai trò', 'Đơn giá (VND/tuần)', 'Hạng mục WBS', 'Người dự phòng'],
    ...MEMBERS.map((m, i) => {
      const p = PROFILE[m.role]
      if (!p) throw new Error(`Thiếu hồ sơ vai trò ${m.role}`)
      return [{ text: String(i + 1), align: 'center' }, m.name, m.role, { text: formatVnd(rate(m)), align: 'right' }, { text: String(wbsOf(m.name).length), align: 'center' }, backupOf(p)]
    }),
  ], { widths: [1.0, 3.6, 3.4, 2.8, 1.8, 3.4], size: 10.5 }))

  out.push(ctx.h2('5.2. Thông tin chung và trách nhiệm từng nhân sự'))
  for (const m of MEMBERS) {
    const p = PROFILE[m.role]
    out.push(ctx.para(`**${m.name} – ${m.role}.** ${m.duties} Kỹ năng yêu cầu: ${p.skills}. Người dự phòng: ${backupOf(p)}.`))
  }

  out.push(ctx.h2('5.3. Ma trận trách nhiệm RACI theo giai đoạn'))
  out.push(ctx.para(
    `Ma trận RACI (Bảng ${ctx.nt()}) được suy ra trực tiếp từ WBS: **R** (Responsible) là thành viên thực hiện ít nhất một hạng mục của giai đoạn; ` +
      `**A** (Accountable) là PM ${pm.name}, người chịu trách nhiệm giải trình kết quả mọi giai đoạn trước khách hàng; **C** (Consulted) là thành viên review ` +
      'hạng mục của người khác trong giai đoạn; **I** (Informed) là thành viên được thông báo kết quả qua họp tuần và công cụ quản lý công việc.',
    { keepNext: true },
  ))
  const col = 12.4 / REAL_PHASES.length
  const fill = { R: 'C6E0B4', 'A/R': 'F8CBAD', A: 'F8CBAD', 'A/C': 'F8CBAD', C: 'FFE699' }
  out.push(ctx.table('Ma trận RACI (thành viên × giai đoạn)', [
    ['Thành viên \\ Giai đoạn', ...REAL_PHASES.map((p) => String(p.no))],
    ...MEMBERS.map((m) => [`${m.name}\n(${m.role})`, ...REAL_PHASES.map((p) => {
      const v = raciOf(m, p.no)
      return { text: v, align: 'center', bold: v !== 'I', shade: fill[v] }
    })]),
  ], { widths: [3.6, ...REAL_PHASES.map(() => col)], size: 10 }))
  out.push(ctx.para(
    'Tên các giai đoạn: ' + REAL_PHASES.map((p) => `GĐ ${p.no} – ${p.name}`).join('; ') + '.',
    { size: 11, italic: true, indent: 0 },
  ))

  out.push(ctx.h2('5.4. Quản lý đội dự án và giao tiếp'))
  out.push(ctx.para(
    `Với ${WBS.length} hạng mục và ${MEMBERS.length} người, nhóm áp dụng kế hoạch giao tiếp đơn giản nhưng cố định để thông tin đến đủ người (phương án ứng phó rủi ro R05):`,
    { keepNext: true },
  ))
  out.push(ctx.bullets([
    `Giai đoạn 1–5: họp theo mốc (họp khởi động ${MEETINGS[0].date}, họp rà soát giai đoạn 1 ${MEETINGS[1].date}, họp rà soát tuần 2 ${MEETINGS[2].date}); từ giai đoạn 6 (${PHASES.find((p) => p.no === 6).start}): họp tuần cố định, trực tuyến, biên bản gửi trong 24 giờ; họp bất thường khi rủi ro mức Cao xảy ra.`,
    'Cập nhật trạng thái công việc hằng ngày trên công cụ quản lý công việc; mọi quyết định đều ghi lại ở đó thay vì chỉ trao đổi miệng.',
    'Review chéo: mọi sản phẩm (tài liệu, mã nguồn) phải có người review trước khi chuyển trạng thái hoàn thành; mã nguồn qua pull request trên GitHub.',
    'Giao tiếp với khách hàng qua một đầu mối duy nhất là PM; báo cáo tiến độ hằng tuần từ giai đoạn lập trình.',
    'Đánh giá đóng góp cuối mỗi giai đoạn dựa trên hạng mục hoàn thành đúng hạn và kết quả review, làm căn cứ đề xuất cộng điểm ở Phần I.',
  ]))
  return out.join('')
}
