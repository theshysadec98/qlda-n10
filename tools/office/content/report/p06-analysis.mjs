// PHẦN VI (1/3): 6.1 Khảo sát và thu thập thông tin, 6.2 Phân tích (use case, đặc tả, phân quyền, yêu cầu phi chức năng).
import { ROLES, MODULES, ADMIN_MODULE, DEMO, PHASES, PROJECT } from '../project.mjs'
import { byNo, memberShort, readPermissions } from './data.mjs'

// Đặc tả 6 use case chính (luồng nghiệp vụ khớp với prototype và kịch bản demo).
const USE_CASES = [
  { id: 'UC01', name: 'Tạo sự kiện và lập kế hoạch', actor: 'Ban tổ chức',
    pre: 'Đã đăng nhập với vai trò Ban tổ chức.',
    main: ['Chọn "Tạo sự kiện", nhập tên, thời gian, địa điểm, sức chứa (wizard 3 bước).', 'Hệ thống kiểm tra dữ liệu, tạo sự kiện rỗng và chuyển tới trang kế hoạch.', 'Ban tổ chức thêm mốc, công việc (Kanban), loại vé, phiên chương trình và hạng mục ngân sách.'],
    alt: ['Ngày kết thúc trước ngày bắt đầu hoặc thiếu trường bắt buộc: báo lỗi ngay tại ô nhập, không tạo sự kiện.', 'Phiên trùng phòng hoặc diễn giả trùng giờ: hiển thị cảnh báo xung đột lịch.'],
    post: 'Sự kiện mới xuất hiện trong bộ chọn sự kiện; mọi trang của sự kiện hiển thị trạng thái rỗng, không lỗi chia cho 0.' },
  { id: 'UC02', name: 'Đăng ký và mua vé', actor: 'Người tham dự',
    pre: 'Sự kiện đang mở bán; loại vé còn hạn mức.',
    main: ['Chọn loại vé và số lượng, nhập mã giảm giá (nếu có).', 'Hệ thống tính tiền sau giảm giá, người dùng bấm "Thanh toán (mô phỏng)".', 'Hệ thống phát hành vé có mã QR, cập nhật số vé đã bán và doanh thu.'],
    alt: [`Mã giảm giá không hợp lệ: báo lỗi, giữ nguyên giá; mã ${DEMO.discountCode} giảm ${DEMO.discountPct}%.`, 'Vượt hạn mức hoặc ngoài thời gian mở bán: từ chối, dữ liệu không thay đổi.'],
    post: 'Vé hiển thị ở "Vé của tôi" kèm QR; đơn hàng ghi nhận ở phân hệ Vé.' },
  { id: 'UC03', name: 'Check-in bằng QR / NFC', actor: 'Nhân sự / TNV (Ban tổ chức dùng chung màn hình)',
    pre: 'Đã chọn sự kiện và cổng check-in.',
    main: ['Quét QR bằng camera, nhập mã vé hoặc chạm thẻ NFC.', 'Hệ thống kiểm tra vé: tồn tại, đúng sự kiện, chưa huỷ, chưa dùng.', 'Ghi nhận check-in (giờ, cổng, phương thức), báo xanh "Check-in thành công", tăng bộ đếm.'],
    alt: ['Vé đã dùng: báo đỏ "Vé đã được check-in" kèm giờ và cổng lần trước.', 'Vé sai sự kiện, đã huỷ, không tồn tại hoặc ô nhập rỗng: báo đúng lý do, không lỗi màn hình.', 'Trình duyệt chặn camera: hiện hướng dẫn, vẫn dùng được "Nhập mã" và "Chạm NFC".'],
    post: 'Số check-in trên Tổng quan và IoT cập nhật; nhân sự được ghi nhận chấm công qua lượt check-in.' },
  { id: 'UC04', name: 'Giám sát mật độ khu vực (IoT)', actor: 'Ban tổ chức, Quản trị hệ thống',
    pre: 'Sự kiện có khu vực và thiết bị cảm biến.',
    main: ['Mở trang IoT & Thiết bị: bản đồ khu vực với số người, nhiệt độ, trạng thái cổng NFC.', 'Số liệu cập nhật vài giây một lần từ cảm biến (bản prototype là mô phỏng).', 'Khu vực đạt ngưỡng đông/quá tải đổi màu và sinh cảnh báo.'],
    alt: ['Thiết bị mất kết nối: hiển thị trạng thái ngoại tuyến, giữ số liệu cuối.', 'Ban tổ chức có thể tạm dừng mô phỏng khi trình diễn.'],
    post: 'Cảnh báo hiện ở chuông thông báo và Tổng quan; AI gợi ý điều thêm nhân sự tới khu quá tải.' },
  { id: 'UC05', name: 'Theo dõi ngân sách', actor: 'Ban tổ chức',
    pre: 'Sự kiện đã có hạng mục ngân sách.',
    main: ['Xem dự toán, thực chi theo hạng mục; thu từ vé và tài trợ.', 'Thêm/sửa khoản chi; hệ thống tính chênh lệch và cân đối thu chi.'],
    alt: ['Thực chi vượt dự toán: đánh dấu hạng mục vượt và cảnh báo.', 'Sự kiện chưa có dữ liệu: hiển thị trạng thái rỗng, phần trăm bằng 0.'],
    post: 'Số liệu ngân sách đồng bộ với thẻ "Ngân sách đã dùng" trên Tổng quan.' },
  { id: 'UC06', name: 'Gửi đánh giá và xem NPS, AI tóm tắt', actor: 'Người tham dự (gửi), Ban tổ chức (xem)',
    pre: 'Người tham dự có vé của sự kiện.',
    main: ['Người tham dự chấm điểm giới thiệu 0–10, đánh giá phiên và viết nhận xét.', 'Hệ thống lưu phản hồi, tính NPS = % ủng hộ − % phản đối.', 'Ban tổ chức xem phân bố điểm, NPS và bản AI tóm tắt ý kiến (mô phỏng).'],
    alt: ['Chưa chọn điểm hoặc điểm ngoài 0–10: không cho gửi.', 'Chưa có phản hồi: NPS bằng 0 và hiển thị trạng thái rỗng.'],
    post: `Kết quả mẫu có sẵn ở sự kiện đã kết thúc "${DEMO.pastEvent}".` },
]

const lines = (arr) => arr.map((s, i) => `${i + 1}. ${s}`).join('\n')

export default function analysis(ctx) {
  const perms = readPermissions()
  const out = []
  out.push(ctx.h2('6.1. Khảo sát và thu thập thông tin'))
  out.push(ctx.para(
    `Giai đoạn khảo sát diễn ra từ ${PHASES.find((p) => p.no === 2).start} đến ${PHASES.find((p) => p.no === 2).end}, nhằm hiểu quy trình tổ chức sự kiện hiện tại của khách hàng, các điểm nghẽn và kỳ vọng ` +
      'đối với hệ thống mới. Nhóm kết hợp phỏng vấn trực tiếp, quan sát tại hiện trường, phiếu khảo sát và nghiên cứu tài liệu (mẫu kế hoạch sự kiện, danh sách khách, ' +
      `hợp đồng nhà cung cấp, báo cáo tài trợ). Bảng ${ctx.nt()} tóm tắt đối tượng, phương pháp và kết quả.`,
    { keepNext: true },
  ))
  const survey = [
    ['2.1', 'Ban tổ chức sự kiện', 'Phỏng vấn theo bộ câu hỏi, phác thảo wireframe cùng người dùng'],
    ['2.2', 'Nhân sự / TNV tại cổng', 'Quan sát quy trình soát vé giờ cao điểm, phiếu khảo sát'],
    ['2.3', 'Nhà tài trợ, nhà cung cấp', 'Phỏng vấn ngắn, thu thập mẫu hợp đồng và báo cáo quyền lợi'],
    ['2.4', 'Địa điểm và thiết bị', 'Khảo sát mạng, vị trí cổng, thử camera điện thoại khi quét QR'],
    ['2.5', 'Khách hàng (đại diện)', 'Họp xác nhận tài liệu yêu cầu (SRS)'],
  ].map(([no, who, how]) => {
    const r = byNo(no)
    return [who, how, `${memberShort(r.owner)}\n${r.start} – ${r.end}`, r.note || r.detail]
  })
  out.push(ctx.table('Đối tượng, phương pháp và kết quả khảo sát', [['Đối tượng', 'Phương pháp', 'Người thực hiện, thời gian', 'Sản phẩm'], ...survey], { widths: [3.4, 6.0, 3.4, 3.2], size: 10.5 }))
  out.push(ctx.para(
    `Lưu ý: vì ${PROJECT.client} là khách hàng giả định, buổi khảo sát được nhóm mô phỏng theo vai trò; các con số nêu dưới đây là giả định để minh hoạ, không phải số liệu đo thực tế.`,
    { italic: true },
  ))
  out.push(ctx.para('Kết quả khảo sát chỉ ra các vấn đề chính, cũng là căn cứ để xác định yêu cầu:', { keepNext: true }))
  out.push(ctx.bullets([
    '**Ùn tắc tại cổng:** soát vé bằng danh sách giấy mất 20–40 giây mỗi khách, không phát hiện được vé chụp màn hình dùng lại → yêu cầu check-in QR/NFC, chống dùng lại vé.',
    '**Dữ liệu rời rạc:** khách, vé, nhân sự, nhà cung cấp nằm ở nhiều bảng tính → yêu cầu gom toàn bộ dữ liệu về một nơi, tổ chức theo từng sự kiện.',
    '**Không nắm tình hình hiện trường:** không biết khu nào đông để điều nhân sự → yêu cầu cảm biến đếm người, bản đồ mật độ, cảnh báo quá tải.',
    '**Ngân sách tổng hợp chậm:** chỉ biết vượt chi sau sự kiện → yêu cầu theo dõi thu chi theo hạng mục và cảnh báo sớm.',
    '**Đối tác hỏi đáp thủ công:** nhà tài trợ và nhà cung cấp liên tục hỏi qua điện thoại → yêu cầu cổng thông tin riêng cho từng đối tác.',
    '**Đánh giá sau sự kiện khó tổng hợp:** phản hồi dạng văn bản nhiều → yêu cầu NPS tự động và AI tóm tắt.',
  ]))

  out.push(ctx.h2('6.2. Phân tích'))
  out.push(ctx.h3('6.2.1. Biểu đồ use case'))
  out.push(ctx.para(
    `Hệ thống có ${ROLES.length} tác nhân tương ứng ${ROLES.length} vai trò. Để dễ đọc trên khổ A4, biểu đồ use case tổng quát được tách thành hai phần: ` +
      `vận hành sự kiện (Hình ${ctx.ref('usecase-operations')}) và đối tác, tài chính, quản trị (Hình ${ctx.ref('usecase-partners-admin')}). Một use case có thể được nhiều tác nhân sử dụng, ` +
      'ví dụ Ban tổ chức và Nhân sự cùng dùng chức năng phân ca và giám sát mật độ.',
  ))
  out.push(ctx.figure(ctx.diagram('usecase-operations'), 'Biểu đồ use case – vận hành sự kiện (Ban tổ chức, Nhân sự / TNV, Người tham dự)', { width: 11.5, maxHeight: 12, key: 'usecase-operations' }))
  out.push(ctx.figure(ctx.diagram('usecase-partners-admin'), 'Biểu đồ use case – đối tác, tài chính và quản trị (Ban tổ chức, Quản trị hệ thống, Nhà cung cấp, Nhà tài trợ)', { width: 11.5, maxHeight: 12, key: 'usecase-partners-admin' }))
  out.push(ctx.h3('6.2.2. Đặc tả các use case chính'))
  out.push(ctx.para(`Sáu use case quan trọng nhất, bao phủ luồng demo chính, được đặc tả theo mẫu: tác nhân, điều kiện trước, luồng chính, luồng phụ/ngoại lệ, điều kiện sau.`))
  for (const uc of USE_CASES) {
    out.push(ctx.table(`Đặc tả use case ${uc.id} – ${uc.name}`, [
      [{ text: 'Mục', align: 'center' }, { text: `${uc.id}: ${uc.name}`, align: 'left' }],
      [{ text: 'Tác nhân', bold: true }, uc.actor],
      [{ text: 'Điều kiện trước', bold: true }, uc.pre],
      [{ text: 'Luồng chính', bold: true }, lines(uc.main)],
      [{ text: 'Luồng phụ / ngoại lệ', bold: true }, uc.alt.map((s) => `– ${s}`).join('\n')],
      [{ text: 'Điều kiện sau', bold: true }, uc.post],
    ], { widths: [3.4, 12.6], size: 10.5 }))
  }
  out.push(ctx.h3('6.2.3. Ma trận phân quyền'))
  out.push(ctx.para(
    `Bảng ${ctx.nt()} là ma trận phân quyền vai trò × phân hệ. Prototype dùng đúng một ma trận này cho menu, chặn đường dẫn (vai trò không có quyền mở URL sẽ được ` +
      'chuyển sang trang 403) và ẩn/hiện nút thao tác; backend kiểm tra lại đúng ma trận này ở phía máy chủ (một test tự động so khớp hai bên).',
    { keepNext: true },
  ))
  const cell = (v) => ({ text: v === 'manage' ? 'Quản lý' : v === 'view' ? 'Xem' : '—', align: 'center', shade: v === 'manage' ? 'C6E0B4' : v === 'view' ? 'DDEBF7' : undefined })
  out.push(ctx.table('Ma trận phân quyền theo vai trò và phân hệ', [
    ['Phân hệ', ...ROLES.map((r) => r.label)],
    ...[...MODULES, ADMIN_MODULE].map((m) => [m.label, ...ROLES.map((r) => cell(perms[r.key][m.key]))]),
  ], { widths: [3.4, ...ROLES.map(() => 2.1)], size: 10 }))
  out.push(ctx.h3('6.2.4. Yêu cầu phi chức năng'))
  out.push(ctx.bullets([
    '**Hiệu năng:** xác thực vé dưới 1 giây ở máy chủ; chịu được giờ cao điểm check-in (kiểm thử tải bằng JMeter ở giai đoạn 7).',
    '**Sẵn sàng:** cổng check-in vẫn hoạt động khi mất mạng ngắn (lưu tạm, đồng bộ lại); sao lưu cơ sở dữ liệu tự động hằng ngày.',
    '**Bảo mật và dữ liệu cá nhân:** xác thực JWT, phân quyền theo vai trò, mã hoá dữ liệu nhạy cảm, ghi nhật ký truy cập, thu thập tối thiểu theo quy định bảo vệ dữ liệu cá nhân.',
    '**Khả dụng:** giao diện tiếng Việt; màn check-in và vé tối ưu cho điện thoại; mọi trang có trạng thái rỗng, đang tải và lỗi rõ ràng.',
    '**Khả năng mở rộng và bảo trì:** frontend chỉ phụ thuộc một interface API nên chuyển từ dữ liệu mô phỏng sang backend thật chỉ là đổi chế độ, không sửa giao diện (đã kiểm chứng ở giai đoạn 6); mã nguồn chia theo phân hệ, mỗi file nhỏ và có test.',
  ]))
  return out.join('')
}
