// PHẦN III: Quản lý về lập kế hoạch dự án — kế hoạch tổng thể (giai đoạn, Gantt theo tuần, mốc, WBS tóm tắt), kế hoạch theo nhân sự.
import { PROJECT, PHASES, WBS, MEMBERS } from '../project.mjs'
import { parseDate } from '../../lib/format.mjs'
import { BACKEND } from '../project.mjs'
import { lowerFirst, REAL_PHASES, wbsInPhase, wbsOf, projectWeeks, overlaps, byNo, memberShort, DONE_PHASES, EARLY_ROWS, IN_PROGRESS_ROWS, doneView } from './data.mjs'

const days = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000) + 1
const ddmm = (d) => d.slice(0, 5)

export default function partIII(ctx) {
  const weeks = projectWeeks()
  const tet = PHASES.find((p) => p.no == null)
  const done = new Set(DONE_PHASES.map((p) => p.no))
  /** Tuần có phần việc làm sớm của giai đoạn (tiến độ thực tế ghi nhận, trước ngày bắt đầu kế hoạch). */
  const early = (p, [a, b]) => wbsInPhase(p.no).some((r) => r.actual && parseDate(r.actualStart) <= parseDate(b) && parseDate(r.actualEnd ?? PROJECT.reportDate) >= parseDate(a) && parseDate(a) < parseDate(p.start))
  // Mốc chính = ngày kết thúc của các hạng mục WBS tạo ra sản phẩm bàn giao quan trọng.
  // Hạng mục làm sớm hiển thị theo ngày thực tế; bảng xếp theo ngày.
  const milestones = ['1.1', '1.2', '2.5', '3.5', '4.3', '5.6', '5.7', '6.6', '6.9', '7.4', '8.3', '9.3', '10.1', '10.2'].map(byNo).map(doneView)
    .sort((a, b) => parseDate(a.end) - parseDate(b.end))
  const out = []

  out.push(ctx.h1('PHẦN III: QUẢN LÝ VỀ LẬP KẾ HOẠCH DỰ ÁN'))
  out.push(ctx.h2('3.1. Lập kế hoạch tổng thể cho dự án'))
  out.push(ctx.para(
    `Dự án được lập kế hoạch theo vòng đời phát triển phần mềm truyền thống, chia thành ${REAL_PHASES.length} giai đoạn trong ${PROJECT.durationWeeks} tuần ` +
      `(${PROJECT.start} – ${PROJECT.end}). Để kịp hạn nộp hồ sơ ngày ${PROJECT.reportDate}, các giai đoạn đầu được bố trí gối đầu nhau: khảo sát bắt đầu ngay khi ` +
      'kế hoạch tổng thể đang hoàn thiện, prototype giao diện chạy song song với phân tích và thiết kế để khách hàng sớm nhìn thấy sản phẩm và góp ý. ' +
      `Giai đoạn 6 đã bắt đầu sớm: tại ngày báo cáo ${EARLY_ROWS.length} hạng mục (${EARLY_ROWS.map((r) => r.no).join(', ')}) đã hoàn thành và ${IN_PROGRESS_ROWS.length} hạng mục ` +
      `(${IN_PROGRESS_ROWS.map((r) => r.no).join(', ')}) đang làm. Mã nguồn backend được làm thử từ ${BACKEND.prototypeFrom} song song với thiết kế và chỉ được hoàn thiện sau khi thiết kế được duyệt; ` +
      'ngày ghi cho các hạng mục này là tiến độ thực tế ghi nhận, mỗi hạng mục bắt đầu sau khi đầu vào của nó (đặc tả, thiết kế, API contract) hoàn thành. ' +
      `Phần còn lại của giai đoạn 6 và các giai đoạn 7–10 là kế hoạch sau ngày báo cáo. Kế hoạch đã tránh kỳ ${tet.name} (${tet.start} – ${tet.end}) bằng cách hoàn tất triển khai trước Tết ` +
      'và dời đào tạo sang tuần sau Tết.',
  ))
  out.push(ctx.table('Các giai đoạn của dự án và trạng thái tại ngày báo cáo', [
    ['GĐ', 'Giai đoạn', 'Bắt đầu', 'Kết thúc', 'Số ngày', 'Hạng mục WBS', 'Trạng thái'],
    ...PHASES.map((p) => [
      { text: p.no == null ? '—' : String(p.no), align: 'center' }, p.name, { text: p.start, align: 'center' }, { text: p.end, align: 'center' },
      { text: String(days(p.start, p.end)), align: 'center' }, { text: p.no == null ? '—' : String(wbsInPhase(p.no).length), align: 'center' },
      { text: p.status, align: 'center', shade: p.status === 'Hoàn thành' ? 'E2EFDA' : p.status === 'Đang làm' ? 'FFF2CC' : p.no == null ? 'F2F2F2' : undefined },
    ]),
  ], { widths: [1.0, 5.2, 2.3, 2.3, 1.5, 1.7, 2.0], size: 10.5 }))

  out.push(ctx.para(
    `Biểu đồ Gantt theo tuần (Bảng ${ctx.nt()}) cho thấy các giai đoạn gối đầu và khoảng nghỉ Tết. Ô màu xanh đậm là giai đoạn đã hoàn thành, ô màu vàng là giai đoạn đang làm, ô màu xanh lá là phần giai đoạn 6 đã thực hiện sớm (tiến độ thực tế ghi nhận), ô màu xanh nhạt là giai đoạn kế hoạch, ` +
      `ô xám là kỳ nghỉ. Ngày bắt đầu các tuần: ${weeks.map((w, i) => `T${i + 1} – ${ddmm(w[0])}`).join(', ')}.`,
    { keepNext: true },
  ))
  const wcol = 11.4 / weeks.length
  out.push(ctx.table('Biểu đồ Gantt các giai đoạn theo tuần', [
    ['Giai đoạn \\ Tuần', ...weeks.map((w, i) => `T${i + 1}`)],
    ...PHASES.map((p) => [
      { text: p.no == null ? p.name : `${p.no}. ${p.name}`, align: 'left' },
      ...weeks.map((w) => ({ text: '', shade: overlaps(p, w) ? (p.no == null ? 'BFBFBF' : done.has(p.no) ? '2F5597' : p.status === 'Đang làm' ? 'FFD966' : '9DC3E6') : early(p, w) ? '70AD47' : undefined })),
    ]),
  ], { widths: [4.6, ...weeks.map(() => wcol)], size: 8 }))

  out.push(ctx.para(`Các mốc chính (milestone) dùng để kiểm soát tiến độ và nghiệm thu từng phần được liệt kê ở Bảng ${ctx.nt()}.`, { keepNext: true }))
  out.push(ctx.table('Các mốc chính của dự án', [
    ['Ngày', 'Mốc', 'Sản phẩm / căn cứ', 'Phụ trách', 'Trạng thái'],
    ...milestones.map((r) => [
      { text: r.end, align: 'center' }, `${r.no} ${r.task}`, r.actual && r.phase >= 6 ? (r.actualEnd ? `Làm sớm (kế hoạch ${byNo(r.no).end}); ${r.detail}` : `Đang làm từ ${r.actualStart} (kế hoạch ${byNo(r.no).end}); ${r.detail}`) : r.note || r.detail, memberShort(r.owner), { text: r.status, align: 'center' },
    ]),
  ], { widths: [2.2, 5.0, 4.6, 2.2, 2.0], size: 10 }))

  out.push(ctx.para(
    `Bảng ${ctx.nt()} tóm tắt WBS theo giai đoạn. WBS đầy đủ (${WBS.length} hạng mục với người thực hiện, người review, ngày bắt đầu, ngày review, ngày kết thúc, trạng thái) ` +
      'nằm ở file **Nhom_10_Phan_cong.xlsx** nộp kèm báo cáo và được dùng làm căn cứ theo dõi hằng ngày.',
    { keepNext: true },
  ))
  out.push(ctx.table('Tóm tắt WBS theo giai đoạn', [
    ['GĐ', 'Các hạng mục chính', 'Người thực hiện'],
    ...REAL_PHASES.map((p) => {
      const rows = wbsInPhase(p.no)
      return [
        { text: String(p.no), align: 'center' },
        rows.map((r) => `${r.no} ${r.task}`).join('\n'),
        [...new Set(rows.map((r) => memberShort(r.owner)))].join(', '),
      ]
    }),
  ], { widths: [1.0, 10.8, 4.2], size: 10 }))

  out.push(ctx.h2('3.2. Chi tiết kế hoạch cho từng bộ phận, nhân sự'))
  out.push(ctx.para(
    'Kế hoạch chi tiết được lập theo ba nguyên tắc. Thứ nhất, mỗi hạng mục có ngày review trước hoặc bằng ngày kết thúc để còn thời gian sửa theo góp ý. ' +
      'Thứ hai, không thành viên nào phụ trách quá hai hạng mục chồng lấn trong cùng một ngày, tránh quá tải khi các giai đoạn gối đầu. ' +
      'Thứ ba, công việc dùng chung một sản phẩm đầu vào luôn bắt đầu sau khi sản phẩm đó hoàn thành; ví dụ các màn hình áp dụng ma trận phân quyền chỉ bắt đầu ' +
      `sau hạng mục ${byNo('3.5').no} (${lowerFirst(byNo('3.5').task)}). Bảng ${ctx.nt()} trình bày lịch làm việc của từng thành viên.`,
  ))
  out.push(ctx.para(
    `Trong giai đoạn lập trình và kiểm thử, ${MEMBERS[0].name} dành một hạng mục riêng cho giám sát tiến độ, cập nhật sổ rủi ro và họp tuần, ` +
      'bảo đảm hoạt động kiểm soát không bị lấn át bởi công việc chuyên môn. Các thay đổi kế hoạch được ghi nhận qua phiếu yêu cầu thay đổi (mục 7.3).',
  ))
  const fmt = (r) =>
    r.actualEnd ? `${r.no} ${r.task} (thực tế ${ddmm(r.actualStart)}–${ddmm(r.actualEnd)}${r.phase >= 6 ? ', làm sớm' : ''})`
      : r.actual ? `${r.no} ${r.task} (đang làm từ ${ddmm(r.actualStart)}; kế hoạch ${ddmm(r.start)}–${ddmm(r.end)})`
        : `${r.no} ${r.task} (${ddmm(r.start)}–${ddmm(r.end)})`
  out.push(ctx.table('Kế hoạch chi tiết theo thành viên', [
    ['Thành viên', 'Đã thực hiện đến ngày báo cáo (GĐ 1–5 và phần GĐ 6 làm sớm, ngày/tháng 2026)', 'Kế hoạch sau ngày báo cáo (12/2026 – 02/2027)'],
    ...MEMBERS.map((m) => {
      const rows = wbsOf(m.name)
      return [
        `${m.name}\n${m.role}`,
        rows.filter((r) => r.status === 'Hoàn thành').map(fmt).join('\n'),
        rows.filter((r) => r.status !== 'Hoàn thành').map(fmt).join('\n'),
      ]
    }),
  ], { widths: [3.2, 6.4, 6.4], size: 9.5 }))
  return out.join('')
}
