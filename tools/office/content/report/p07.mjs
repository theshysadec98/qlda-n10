// PHẦN VII: Giám sát, theo dõi và kiểm soát dự án — nhật ký thi công (suy ra từ WBS theo ngày), nhật ký giám sát (review), kiểm soát thay đổi.
import { PROJECT, MEETINGS, MEMBERS, WBS, CHANGES, BACKEND } from '../project.mjs'
import { parseDate } from '../../lib/format.mjs'
import { constructionLog, weekday, memberShort, DONE_ROWS, EARLY_ROWS, IN_PROGRESS_ROWS, REAL_PHASES, wbsInPhase, byNo, lowerFirst, doneView } from './data.mjs'
import { changeRequest, qualityPlan } from './p07-quality.mjs'

export default function partVII(ctx) {
  const pm = MEMBERS.find((m) => m.role === 'PM')
  const log = constructionLog()
  const doneRows = DONE_ROWS.map(doneView)
  const out = []

  out.push(ctx.h1('PHẦN VII: GIÁM SÁT, THEO DÕI VÀ KIỂM SOÁT DỰ ÁN'))
  out.push(ctx.para(
    'Dự án được giám sát theo hai lớp. Lớp thứ nhất là **nhật ký thi công**: ghi theo ngày các hạng mục bắt đầu, được review và hoàn thành, đối chiếu trực tiếp với WBS. ' +
      'Lớp thứ hai là **nhật ký giám sát**: mỗi hạng mục được một thành viên khác review vào ngày review đã lên lịch, PM tổng hợp kết quả, theo dõi chênh lệch tiến độ ' +
      'và quyết định hành động khắc phục.',
  ))
  out.push(ctx.h2('7.1. Nhật ký thi công dự án'))
  out.push(ctx.para(
    `Bảng ${ctx.nt()} là nhật ký thi công từ ${PROJECT.start} đến ${PROJECT.reportDate}, gồm ${doneRows.length} hạng mục đã hoàn thành thuộc ${new Set(doneRows.map((r) => r.phase)).size} giai đoạn ` +
      `(kể cả ${EARLY_ROWS.length} hạng mục giai đoạn 6 làm sớm), cùng ngày bắt đầu của ${IN_PROGRESS_ROWS.length} hạng mục đang làm; hạng mục có tiến độ thực tế ghi nhận được ghi theo ngày thực tế. ` +
      'Ngày không có mốc bắt đầu hay kết thúc ghi các hạng mục đang tiếp tục thực hiện.',
    { keepNext: true },
  ))
  const meetingOn = (d) => MEETINGS.find((m) => (m.start ?? m.date) === d)
  out.push(ctx.table(`Nhật ký thi công theo ngày (${PROJECT.start} – ${PROJECT.reportDate})`, [
    ['Ngày', 'Công việc thực hiện', 'Người thực hiện'],
    ...log.map(({ date, events, ongoing }) => {
      const lines = events.map((e) => `${e.kind}: ${e.r.no} ${e.r.task}`)
      const mt = meetingOn(date)
      if (mt) lines.unshift(`Họp nhóm lần ${mt.no}${mt.purpose ? ` (${mt.date}): ${lowerFirst(mt.purpose)}` : ' (trực tuyến)'}`)
      if (!events.length) lines.push(`Tiếp tục: ${ongoing.map((r) => r.no).join(', ')}`)
      const who = [...new Set([...events.map((e) => e.r.owner), ...(events.length ? [] : ongoing.map((r) => r.owner))].map(memberShort))]
      return [{ text: `${date.slice(0, 5)}\n${weekday(date)}`, align: 'center' }, lines.join('\n'), who.join(', ')]
    }),
  ], { widths: [2.2, 10.0, 3.8], size: 9.5 }))

  out.push(ctx.h2('7.2. Nhật ký giám sát thi công dự án'))
  out.push(ctx.para(
    `Bảng ${ctx.nt()} ghi lại các lần kiểm tra: review từng hạng mục theo lịch trong WBS và các điểm kiểm soát của PM (${pm.name}). ` +
      'Kết quả "Đạt" nghĩa là sản phẩm được người review chấp nhận và hạng mục được chuyển sang trạng thái hoàn thành đúng ngày kết thúc kế hoạch (hạng mục làm sớm: ngày thực tế).',
    { keepNext: true },
  ))
  const reviews = doneRows.map((r) => ({
    date: r.reviewAt, what: `Review ${r.no} ${r.task}${r.note ? ` (${r.note})` : ''}`, who: memberShort(r.reviewer), result: `Đạt; hoàn thành ${r.end.slice(0, 5)}`,
  }))
  const checkpoints = [
    { date: byNo('1.1').end, what: 'Họp khởi động: chốt phạm vi, công nghệ, phân công giai đoạn 1', who: memberShort(pm.name), result: 'Biên bản họp lần 1' },
    { date: byNo('1.2').end, what: `Kiểm tra hạn giai đoạn 1 (${MEETINGS[0].phase1Deadline})`, who: memberShort(pm.name), result: 'Đủ sản phẩm giai đoạn 1' },
    { date: MEETINGS[1].start, what: `Họp nhóm lần 2 (${MEETINGS[1].date}): ${lowerFirst(MEETINGS[1].purpose)}`, who: memberShort(pm.name), result: `Biên bản: ${lowerFirst(MEETINGS[1].minutes)}` },
    { date: byNo('2.5').end, what: 'Chốt phạm vi với khách hàng (SRS v1), mở thủ tục kiểm soát thay đổi', who: memberShort(pm.name), result: 'Khách hàng xác nhận' },
    { date: byNo('3.5').end, what: 'Rà soát kết thúc giai đoạn phân tích: use case, đặc tả, ma trận phân quyền', who: memberShort(pm.name), result: 'Đạt, mở các hạng mục áp ma trận quyền' },
    { date: byNo('4.6').end, what: 'Rà soát kết thúc giai đoạn thiết kế: kiến trúc, ERD, API contract, test case', who: memberShort(pm.name), result: 'Đạt' },
    { date: byNo('6.4').actualEnd, what: 'Rà soát backend và kết nối frontend: mvnw verify, contract test mock và API thật, kịch bản demo 6 bước trên backend', who: memberShort(pm.name), result: `Đạt; ${EARLY_ROWS.map((r) => r.no).join(', ')} hoàn thành, ${IN_PROGRESS_ROWS.map((r) => r.no).join(', ')} tiếp tục` },
    { date: byNo('5.7').end, what: 'Nghiệm thu nội bộ frontend, backend và hồ sơ: chạy kịch bản demo 6 bước, đối chiếu số liệu 4 file hồ sơ', who: memberShort(pm.name), result: 'Đạt, sẵn sàng nộp' },
  ]
  const all = [...reviews, ...checkpoints].sort((a, b) => parseDate(a.date) - parseDate(b.date))
  out.push(ctx.table('Nhật ký giám sát (review và điểm kiểm soát)', [
    ['Ngày', 'Nội dung kiểm tra', 'Người giám sát', 'Kết quả'],
    ...all.map((x) => [{ text: x.date.slice(0, 5), align: 'center' }, x.what, x.who, x.result]),
  ], { widths: [1.6, 8.8, 2.4, 3.2], size: 9.5 }))

  out.push(ctx.h2('7.3. Theo dõi tiến độ và kiểm soát thay đổi'))
  out.push(ctx.para(`Tiến độ theo giai đoạn tại ngày ${PROJECT.reportDate} được tổng hợp ở Bảng ${ctx.nt()}.`, { keepNext: true }))
  out.push(ctx.table('Tiến độ thực hiện theo giai đoạn', [
    ['GĐ', 'Giai đoạn', 'Hạng mục', 'Hoàn thành', 'Tỉ lệ', 'Đánh giá'],
    ...REAL_PHASES.map((p) => {
      const n = wbsInPhase(p.no).length
      const d = wbsInPhase(p.no).filter((r) => r.status === 'Hoàn thành').length
      const ip = wbsInPhase(p.no).filter((r) => r.status === 'Đang làm').length
      return [{ text: String(p.no), align: 'center' }, p.name, { text: String(n), align: 'center' }, { text: String(d), align: 'center' },
        { text: `${Math.round((d * 100) / n)}%`, align: 'center' }, d + ip > 0 && parseDate(p.start) > parseDate(PROJECT.reportDate) ? `Vượt tiến độ (${d} xong sớm, ${ip} đang làm)` : parseDate(p.start) > parseDate(PROJECT.reportDate) ? 'Chưa đến hạn' : 'Đúng tiến độ']
    }),
  ], { widths: [1.0, 6.0, 1.8, 2.0, 1.6, 3.6], size: 10.5 }))
  out.push(ctx.para(
    `Tổng cộng ${doneRows.length}/${WBS.length} hạng mục đã hoàn thành (trong đó ${EARLY_ROWS.length} hạng mục làm sớm) và ${IN_PROGRESS_ROWS.length} hạng mục đang làm trước kế hoạch, không có hạng mục trễ hạn. Với các hạng mục giai đoạn 6, mã được làm thử từ ${BACKEND.prototypeFrom} song song với thiết kế và hoàn thiện sau khi thiết kế được duyệt; ngày ghi nhận là tiến độ thực tế, không sớm hơn ngày đầu vào hoàn thành. Các biện pháp kiểm soát áp dụng trong suốt dự án:`,
    { keepNext: true },
  ))
  out.push(ctx.bullets([
    `**Kiểm soát phạm vi:** phạm vi được chốt cùng SRS ngày ${byNo('2.5').end}; mọi yêu cầu mới đi qua phiếu yêu cầu thay đổi, có đánh giá ảnh hưởng tới thời gian, chi phí và chữ ký khách hàng.`,
    '**Kiểm soát tiến độ:** so sánh ngày hoàn thành thực tế với WBS mỗi ngày; hạng mục trễ quá 2 ngày được đưa vào buổi họp gần nhất để điều chỉnh nguồn lực.',
    '**Kiểm soát chi phí:** khoản chi ngoài dự toán cần phiếu đề xuất (PM duyệt nếu dưới 5% nhóm chi phí, vượt mức cần khách hàng đồng ý bằng văn bản); dự phòng chỉ giải ngân cho rủi ro có trong sổ đăng ký; đơn giá dịch vụ bên thứ ba chốt trong hợp đồng; theo dõi EVM hằng tuần (mục 4.3).',
    '**Kiểm soát chất lượng:** theo kế hoạch quản lý chất lượng ở mục 7.4.',
    '**Kiểm soát rủi ro:** sổ rủi ro (Phần VIII) được cập nhật hằng tuần; rủi ro mức Cao có người theo dõi và dấu hiệu cảnh báo sớm.',
  ]))
  out.push(changeRequest(ctx))
  out.push(ctx.para(`Các yêu cầu thay đổi đã được duyệt đến ngày ${PROJECT.reportDate} (biên bản họp lần 1 giữ nguyên quyết định ban đầu):`, { keepNext: true }))
  out.push(ctx.table('Yêu cầu thay đổi đã duyệt', [
    ['Mã / ngày', 'Nội dung thay đổi', 'Lý do', 'Ảnh hưởng', 'Đề xuất / duyệt'],
    ...CHANGES.map((c) => [`${c.id}\n${c.date}\n(WBS ${c.wbs})`, c.change, c.reason, c.impact, `${memberShort(c.by)} / ${c.approvedBy}`]),
  ], { widths: [2.0, 4.0, 3.6, 3.8, 2.6], size: 9.5 }))
  out.push(qualityPlan(ctx))
  return out.join('')
}
