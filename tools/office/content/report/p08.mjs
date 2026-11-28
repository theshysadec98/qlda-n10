// PHẦN VIII: Quản lý rủi ro — quy trình, thang điểm, ba nhóm rủi ro (bảng), ma trận xác suất × ảnh hưởng.
import { RISKS, riskLevel } from '../project.mjs'
import { memberShort } from './data.mjs'

const LEVEL_FILL = { Cao: 'F4B183', 'Trung bình': 'FFE699', Thấp: 'C6E0B4' }
const GROUPS = [
  { key: 'truyền thống', title: '8.2. Các rủi ro truyền thống', intro: 'Đây là các rủi ro thường gặp ở mọi dự án phần mềm, liên quan đến ước lượng, phạm vi, con người, chất lượng và giao tiếp.' },
  { key: 'dự án', title: '8.3. Các rủi ro của dự án', intro: 'Đây là các rủi ro đặc thù của SmartEvent, gắn với thiết bị IoT/NFC, check-in giờ cao điểm, dữ liệu cá nhân và các dịch vụ bên thứ ba.' },
  { key: 'bất khả kháng', title: '8.4. Các rủi ro bất khả kháng', intro: 'Đây là các rủi ro nằm ngoài khả năng kiểm soát của đội dự án; mục tiêu là giảm thiểu ảnh hưởng và có phương án dự phòng.' },
]

export default function partVIII(ctx) {
  const score = (r) => r.prob * r.impact
  const out = []
  out.push(ctx.h1('PHẦN VIII: QUẢN LÝ RỦI RO CỦA DỰ ÁN'))
  out.push(ctx.h2('8.1. Quy trình và thang đánh giá rủi ro'))
  out.push(ctx.para(
    'Rủi ro được quản lý theo vòng lặp: nhận diện → phân tích định tính → lập phương án ứng phó → theo dõi và cập nhật hằng tuần. Mỗi rủi ro được chấm **xác suất** (XS) ' +
      'và **mức ảnh hưởng** (AH) theo thang 1–5 (1 rất thấp, 5 rất cao); **điểm rủi ro = XS × AH**. Mức rủi ro: điểm từ 15 trở lên là **Cao**, từ 8 đến 14 là **Trung bình**, ' +
      `dưới 8 là **Thấp**. Sổ đăng ký hiện có ${RISKS.length} rủi ro chia ba nhóm; mỗi rủi ro có một người phụ trách theo dõi.`,
  ))
  out.push(ctx.para(
    `Rủi ro mức Cao được ưu tiên giảm thiểu ngay từ khâu lập kế hoạch: ví dụ việc đặt mua thiết bị IoT/NFC được đưa thành một hạng mục WBS riêng với hạn nhận hàng sớm, ` +
      'lịch triển khai được kéo về trước Tết. Khoản dự phòng ở Phần IV dành cho các rủi ro đã nhận diện.',
  ))
  for (const g of GROUPS) {
    const rows = RISKS.filter((r) => r.group === g.key)
    out.push(ctx.h2(g.title))
    out.push(ctx.para(g.intro, { keepNext: true }))
    out.push(ctx.table(`Sổ đăng ký rủi ro – nhóm ${g.key}`, [
      ['Mã', 'Mô tả rủi ro', 'XS', 'AH', 'Điểm', 'Mức', 'Phương án ứng phó', 'Phụ trách'],
      ...rows.map((r) => {
        const s = score(r)
        const lv = riskLevel(s)
        return [{ text: r.id, align: 'center' }, r.desc, { text: String(r.prob), align: 'center' }, { text: String(r.impact), align: 'center' },
          { text: String(s), align: 'center', bold: true }, { text: lv, align: 'center', shade: LEVEL_FILL[lv] }, r.response, memberShort(r.owner)]
      }),
    ], { widths: [1.1, 3.9, 0.9, 0.9, 1.1, 1.6, 4.9, 1.6], size: 9.5 }))
  }

  out.push(ctx.h2('8.5. Ma trận rủi ro (xác suất × ảnh hưởng)'))
  const by = (lv) => RISKS.filter((r) => riskLevel(score(r)) === lv)
  out.push(ctx.para(
    `Bảng ${ctx.nt()} đặt mã từng rủi ro vào ô tương ứng với xác suất (hàng) và mức ảnh hưởng (cột); màu ô thể hiện mức rủi ro, ` +
      'góc trên bên phải là vùng cần theo dõi sát nhất. ' +
      `Tổng hợp: ${by('Cao').length} rủi ro mức Cao (${by('Cao').map((r) => r.id).join(', ')}), ${by('Trung bình').length} rủi ro mức Trung bình và ` +
      (by('Thấp').length ? `${by('Thấp').length} rủi ro mức Thấp. ` : 'không có rủi ro mức Thấp (sổ chỉ ghi rủi ro đủ đáng kể để theo dõi). ') +
      'Rủi ro mức Cao tập trung vào phạm vi, thiết bị IoT/NFC, tải giờ cao điểm và kỳ nghỉ Tết; tất cả đã có phương án phòng ngừa và người phụ trách.',
    { keepNext: true },
  ))
  const levels = [5, 4, 3, 2, 1]
  out.push(ctx.table('Ma trận xác suất × ảnh hưởng', [
    ['Xác suất \\ Ảnh hưởng', ...[1, 2, 3, 4, 5].map((i) => `${i}`)],
    ...levels.map((p) => [
      { text: String(p), align: 'center', bold: true },
      ...[1, 2, 3, 4, 5].map((i) => ({
        text: RISKS.filter((r) => r.prob === p && r.impact === i).map((r) => r.id).join(', '),
        align: 'center', bold: true, shade: LEVEL_FILL[riskLevel(p * i)],
      })),
    ]),
  ], { widths: [3.6, 2.4, 2.4, 2.4, 2.4, 2.4], size: 10.5 }))
  return out.join('')
}
