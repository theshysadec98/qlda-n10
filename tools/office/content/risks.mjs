// Sổ đăng ký rủi ro. short / responseShort: bản rút gọn cho slide (bắt buộc với 5 rủi ro điểm cao nhất).
// prob (xác suất) và impact (ảnh hưởng) chấm theo thang 1–5; điểm = prob × impact.

import { WBS } from './plan.mjs'

const SRS_END = WBS.find((r) => r.no === '2.5').end
const BINH = 'Bùi Thị Thanh Bình'
const PHUC = 'Nguyễn Xuân Phúc'
const DAT = 'Lương Duy Đạt'
const HOANG = 'Lý Minh Hoàng'
const NHAN = 'Hà Văn Nhân'
const TIEN = 'Nguyễn Xuân Tiến'

export const RISKS = [
  // Rủi ro truyền thống (quản lý dự án phần mềm nói chung)
  { id: 'R01', short: 'Ước lượng sai khối lượng, trễ tiến độ', responseShort: 'Đệm 10–15% thời gian, theo dõi WBS hằng tuần, ưu tiên MoSCoW',
    group: 'truyền thống', desc: 'Ước lượng sai khối lượng công việc, các giai đoạn sau bị dồn và trễ tiến độ', prob: 3, impact: 4,
    response: 'Đệm 10–15% thời gian cho mỗi giai đoạn; theo dõi tiến độ hằng tuần theo WBS; ưu tiên chức năng theo MoSCoW', owner: BINH },
  { id: 'R02', short: 'Phạm vi phình to sau khi chốt SRS', responseShort: `Chốt phạm vi ${SRS_END}; thay đổi qua phiếu yêu cầu có khách hàng ký`,
    group: 'truyền thống', desc: 'Phạm vi phình to (scope creep): khách hàng liên tục bổ sung yêu cầu sau khi đã chốt SRS', prob: 4, impact: 4,
    response: `Chốt phạm vi ngày ${SRS_END} (SRS v1, WBS 2.5); mọi thay đổi đi qua phiếu yêu cầu thay đổi có đánh giá chi phí/thời gian và chữ ký khách hàng`, owner: BINH },
  { id: 'R03', group: 'truyền thống', desc: 'Thành viên chủ chốt vắng mặt dài ngày (ốm, thi cử, việc riêng)', prob: 3, impact: 4,
    response: 'Mỗi mảng có người dự phòng (pair); tài liệu hoá và review chéo mã nguồn; cập nhật trạng thái công việc hằng ngày', owner: BINH },
  { id: 'R04', group: 'truyền thống', desc: 'Chất lượng mã nguồn thấp, nợ kỹ thuật làm chậm giai đoạn tích hợp', prob: 3, impact: 3,
    response: 'Coding convention thống nhất; bắt buộc review pull request; CI chạy lint và unit test trước khi merge', owner: HOANG },
  { id: 'R05', group: 'truyền thống', desc: 'Giao tiếp trong nhóm kém, họp trực tuyến vắng thành viên, thông tin không đến đủ người', prob: 3, impact: 3,
    response: 'Lịch họp cố định hằng tuần; biên bản họp gửi trong 24 giờ; mọi quyết định ghi lên công cụ quản lý công việc', owner: BINH },

  // Rủi ro riêng của dự án SmartEvent
  { id: 'R06', short: 'Thiết bị IoT/NFC giao chậm hoặc lỗi', responseShort: 'Đặt hàng trước 15/12/2026, có nhà cung cấp dự phòng; QR thay NFC khi thiếu',
    group: 'dự án', desc: 'Thiết bị IoT/NFC (đầu đọc NFC, cảm biến đếm người) giao chậm hoặc lỗi, không kịp lắp đặt', prob: 3, impact: 5,
    response: 'Đặt hàng trước 15/12/2026, nhận trước 28/12/2026 (WBS 6.6) để còn thời gian tích hợp và đổi hàng lỗi; có nhà cung cấp dự phòng; hệ thống vẫn chạy bằng QR khi thiếu NFC; giữ chế độ mô phỏng để kiểm thử', owner: HOANG },
  { id: 'R07', group: 'dự án', desc: 'Camera điện thoại hoặc trình duyệt không tương thích khi quét QR (chặn quyền camera, máy đời cũ)', prob: 3, impact: 4,
    response: 'Luôn có ô nhập mã thủ công và chạm NFC; kiểm thử trên nhiều dòng máy và trình duyệt; hướng dẫn cấp quyền camera ngay trên màn hình', owner: DAT },
  { id: 'R08', short: 'Quá tải khi check-in giờ cao điểm', responseShort: 'Kiểm thử tải JMeter, cache Redis, cổng check-in chạy offline',
    group: 'dự án', desc: 'Quá tải hệ thống vào giờ cao điểm check-in đầu sự kiện', prob: 3, impact: 5,
    response: 'Kiểm thử tải bằng JMeter; cache Redis cho tra cứu vé; mở rộng máy chủ theo chiều ngang; cổng check-in chạy offline và đồng bộ sau', owner: HOANG },
  { id: 'R09', group: 'dự án', desc: 'Lộ lọt dữ liệu cá nhân người tham dự, vi phạm Luật Bảo vệ dữ liệu cá nhân 2025 (Luật số 91/2025/QH15, hiệu lực 01/01/2026) và văn bản hướng dẫn', prob: 2, impact: 5,
    response: 'Thu thập tối thiểu, có điều khoản đồng ý; mã hoá dữ liệu nhạy cảm; phân quyền theo role; ghi nhật ký truy cập; rà soát bảo mật trước khi triển khai', owner: NHAN },
  { id: 'R10', group: 'dự án', desc: 'Nhà cung cấp API bên thứ ba (AI, SMS, bản đồ, thanh toán) thay đổi API hoặc tăng giá', prob: 3, impact: 3,
    response: 'Bọc mỗi dịch vụ ngoài sau một lớp adapter; theo dõi thông báo thay đổi; chốt đơn giá trong hợp đồng; có phương án dịch vụ thay thế', owner: NHAN },
  { id: 'R11', group: 'dự án', desc: 'Kết quả AI (dự báo lượng khách, gợi ý nhân sự) sai lệch, dẫn tới điều phối sai', prob: 3, impact: 3,
    response: 'AI chỉ đưa gợi ý, Ban tổ chức là người quyết định; hiệu chỉnh bằng dữ liệu các sự kiện trước; hiển thị rõ mức độ tin cậy', owner: PHUC },
  { id: 'R12', group: 'dự án', desc: 'Khách hàng chậm phản hồi, chậm xác nhận yêu cầu hoặc chậm tham gia UAT', prob: 3, impact: 3,
    response: 'Thống nhất đầu mối và thời hạn phản hồi 2 ngày làm việc trong hợp đồng; lên lịch UAT sớm; báo cáo tiến độ hằng tuần cho khách hàng', owner: BINH },

  // Rủi ro bất khả kháng
  { id: 'R13', short: 'Nghỉ Tết Đinh Mùi gián đoạn công việc', responseShort: 'Triển khai xong trước 05/02/2027; đào tạo dời sang 15/02/2027',
    group: 'bất khả kháng', desc: 'Nghỉ Tết Nguyên đán Đinh Mùi (06–14/02/2027): nhóm và nhà cung cấp thiết bị nghỉ, công việc bị gián đoạn', prob: 5, impact: 3,
    response: 'Hoàn tất triển khai trước 05/02/2027; không xếp việc trong kỳ nghỉ; thiết bị đã nhận và nghiệm thu trước 28/12/2026 (WBS 6.6); đào tạo dời sang 15/02/2027', owner: BINH },
  { id: 'R14', group: 'bất khả kháng', desc: 'Thiên tai, bão lũ hoặc mất điện tại địa điểm tổ chức sự kiện', prob: 2, impact: 4,
    response: 'Bộ lưu điện (UPS) cho thiết bị cổng; check-in offline; sao lưu dữ liệu trên cloud; phối hợp Ban tổ chức về phương án dời lịch', owner: TIEN },
  { id: 'R15', group: 'bất khả kháng', desc: 'Dịch bệnh khiến sự kiện bị hoãn, giảm quy mô hoặc phải chuyển sang trực tuyến', prob: 2, impact: 4,
    response: 'Hệ thống hỗ trợ sự kiện kết hợp trực tiếp/trực tuyến; điều khoản hợp đồng về hoãn tiến độ; giữ lịch triển khai linh hoạt', owner: BINH },
  { id: 'R16', group: 'bất khả kháng', desc: 'Sự cố diện rộng của nhà cung cấp cloud hoặc nhà mạng (đứt cáp, mất kết nối Internet)', prob: 2, impact: 4,
    response: 'Triển khai nhiều vùng sẵn sàng; đường truyền 4G dự phòng tại cổng; cổng check-in lưu tạm dữ liệu và đồng bộ khi có mạng', owner: HOANG },
]

/** Mức rủi ro theo điểm prob × impact: ≥ 15 Cao, 8–14 Trung bình, < 8 Thấp. */
export const riskLevel = (score) => (score >= 15 ? 'Cao' : score >= 8 ? 'Trung bình' : 'Thấp')

/** n rủi ro điểm (prob × impact) cao nhất; cùng điểm thì giữ thứ tự mã rủi ro. */
export const topRisks = (n) => [...RISKS].sort((a, b) => b.prob * b.impact - a.prob * a.impact || a.id.localeCompare(b.id)).slice(0, n)
