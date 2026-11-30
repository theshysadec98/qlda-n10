// Biên bản họp tuần lần 2 (29/11/2026) và lần 3 (05/12/2026).
// Phần "rà soát" và "việc cần làm" lấy từ WBS (content/plan.mjs) theo ngày kết thúc kế hoạch, nên luôn khớp bảng phân công.
// Những gì chỉ nhóm biết (giờ họp, hình thức, ai dự, vướng mắc thực tế) để `[cần điền]`.
import { WBS, CHANGES } from './plan.mjs'
import { RISKS } from './risks.mjs'
import { MEMBERS, MEETINGS } from './team.mjs'
import { parseDate } from '../lib/format.mjs'

const risk = (id) => RISKS.find((r) => r.id === id)
const CR = CHANGES[0]
const pick = (i) => { const { time, form, attendance, participants } = MEETINGS[i]; return { time, form, attendance, participants } }

const endsIn = (from, to) => WBS.filter((t) => parseDate(t.end) >= parseDate(from) && parseDate(t.end) <= parseDate(to))

/** Gom việc theo người làm, giữ thứ tự thành viên trong MEMBERS. */
export const byOwner = (rows) =>
  MEMBERS.map((m) => ({ member: m, tasks: rows.filter((t) => t.owner === m.name) })).filter((x) => x.tasks.length)

export const WEEKLY_MEETINGS = [
  {
    no: 2,
    date: '29/11/2026',
    weekday: 'Chủ Nhật',
    ...pick(1),
    purpose: 'Rà soát kết quả giai đoạn 1 và phân công tuần 2',
    review: endsIn('20/11/2026', '29/11/2026'),
    next: endsIn('30/11/2026', '05/12/2026'),
    nextLabel: 'Tuần 2 (30/11 – 05/12/2026)',
    deadline: '05/12/2026',
    // Vướng mắc/rủi ro lấy từ sổ rủi ro và phiếu thay đổi của dự án (không phải lời phát biểu trong buổi họp).
    issues: [
      `${risk('R02').id} – ${risk('R02').desc}: SRS v1 chốt ngày ${WBS.find((t) => t.no === '2.5').end}, từ đó mọi thay đổi đi qua phiếu yêu cầu thay đổi.`,
      `${risk('R06').id} – ${risk('R06').desc}: cần chốt nhà cung cấp và đặt hàng trước 15/12/2026.`,
      `${risk('R03').id} – ${risk('R03').desc}: tuần 2 dồn nhiều đặc tả use case lên cùng một số người, cần review chéo.`,
    ],
    conclusions: [
      'Rà soát xong các hạng mục giai đoạn 1 (khởi động, lập kế hoạch, khởi tạo mã nguồn, ERD bản đầu, kế hoạch kiểm thử) và khảo sát yêu cầu; kết quả ghi ở mục 3.1.',
      'Thống nhất phân công giai đoạn 3 (phân tích) và 4 (thiết kế) cho tuần 2 như mục 6, hạn hoàn thành 05/12/2026.',
      'Buổi họp lần 3 vào ngày 05/12/2026 để rà soát kết quả tuần 2.',
    ],
  },
  {
    no: 3,
    date: '05/12/2026',
    weekday: 'Thứ Bảy',
    ...pick(2),
    purpose: 'Rà soát kết quả tuần 2 và phân công tuần 3 (chuẩn bị báo cáo giữa kỳ 10/12/2026)',
    review: endsIn('30/11/2026', '05/12/2026'),
    next: endsIn('06/12/2026', '10/12/2026'),
    nextLabel: 'Tuần 3 (06/12 – 10/12/2026)',
    deadline: '10/12/2026',
    issues: [
      `${CR.id} (${CR.date}, hạng mục ${CR.wbs}): ${CR.change}. Lý do: ${CR.reason}. Ảnh hưởng: ${CR.impact}.`,
      `${risk('R06').id} – ${risk('R06').desc}: còn đến 15/12/2026 để đặt hàng.`,
      `Thời gian: hạn báo cáo giữa kỳ 10/12/2026 nên tuần 3 dồn prototype, API contract, test case và hồ sơ; ưu tiên hoàn thành 4.3, 5.4–5.7 trước.`,
    ],
    conclusions: [
      'Rà soát xong các hạng mục tuần 2 (use case, đặc tả, kiến trúc, ERD, wireframe, prototype nền); kết quả ghi ở mục 3.1.',
      'Thống nhất phân công tuần 3 như mục 6, hạn hoàn thành 10/12/2026 để kịp báo cáo giữa kỳ.',
      'Các hạng mục giai đoạn 6 (lập trình backend & tích hợp) bắt đầu theo kế hoạch từ 11/12/2026, trừ phần đã làm sớm ghi trong bảng phân công.',
    ],
  },
]
