// Biên bản họp tuần lần 2 (29/11/2026) và lần 3 (05/12/2026).
// Phần "rà soát" và "việc cần làm" lấy từ WBS (content/plan.mjs) theo ngày kết thúc kế hoạch, nên luôn khớp bảng phân công.
// Những gì chỉ nhóm biết (giờ họp, hình thức, ai dự, vướng mắc thực tế) để `[cần điền]`.
import { WBS } from './plan.mjs'
import { MEMBERS } from './team.mjs'
import { parseDate } from '../lib/format.mjs'

const FILL = '[cần điền]'

const endsIn = (from, to) => WBS.filter((t) => parseDate(t.end) >= parseDate(from) && parseDate(t.end) <= parseDate(to))

/** Gom việc theo người làm, giữ thứ tự thành viên trong MEMBERS. */
export const byOwner = (rows) =>
  MEMBERS.map((m) => ({ member: m, tasks: rows.filter((t) => t.owner === m.name) })).filter((x) => x.tasks.length)

export const WEEKLY_MEETINGS = [
  {
    no: 2,
    date: '29/11/2026',
    weekday: 'Chủ Nhật',
    time: FILL,
    form: FILL,
    attendance: FILL,
    participants: FILL,
    draft: false,
    purpose: 'Rà soát kết quả giai đoạn 1 và phân công tuần 2',
    review: endsIn('20/11/2026', '29/11/2026'),
    next: endsIn('30/11/2026', '05/12/2026'),
    nextLabel: 'Tuần 2 (30/11 – 05/12/2026)',
    deadline: '05/12/2026',
    issues: FILL,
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
    time: FILL,
    form: FILL,
    attendance: FILL,
    participants: FILL,
    draft: true,
    purpose: 'Rà soát kết quả tuần 2 và phân công tuần 3 (chuẩn bị báo cáo giữa kỳ 10/12/2026)',
    review: endsIn('30/11/2026', '05/12/2026'),
    next: endsIn('06/12/2026', '10/12/2026'),
    nextLabel: 'Tuần 3 (06/12 – 10/12/2026)',
    deadline: '10/12/2026',
    issues: FILL,
    conclusions: [
      'Rà soát xong các hạng mục tuần 2 (use case, đặc tả, kiến trúc, ERD, wireframe, prototype nền); kết quả ghi ở mục 3.1.',
      'Thống nhất phân công tuần 3 như mục 6, hạn hoàn thành 10/12/2026 để kịp báo cáo giữa kỳ.',
      'Các hạng mục giai đoạn 6 (lập trình backend & tích hợp) bắt đầu theo kế hoạch từ 11/12/2026, trừ phần đã làm sớm ghi trong bảng phân công.',
    ],
  },
]
