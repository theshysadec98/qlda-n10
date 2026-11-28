// Dự toán chi phí dự án (VND). Tổng dự toán = tổng các dòng + dự phòng 10%, làm tròn đến nghìn đồng.
// Đơn giá nhân công theo tuần (đã gồm bảo hiểm, phụ cấp) cho thị trường phần mềm SME tại Việt Nam.

const W = 14 // số tuần của dự án (20/11/2026 – 26/02/2027)

export const BUDGET = {
  contingencyPct: 10,
  lines: [
    // Nhân công: 6 người × 14 tuần
    { group: 'Nhân công', item: 'Quản lý dự án (PM) – Bùi Thị Thanh Bình', unit: 'tuần', qty: W, unitPrice: 7_000_000 },
    { group: 'Nhân công', item: 'Phân tích nghiệp vụ & thiết kế UI/UX – Nguyễn Xuân Phúc', unit: 'tuần', qty: W, unitPrice: 6_000_000 },
    { group: 'Nhân công', item: 'Lập trình frontend – Lương Duy Đạt', unit: 'tuần', qty: W, unitPrice: 5_500_000 },
    { group: 'Nhân công', item: 'Tech Lead / lập trình backend – Lý Minh Hoàng', unit: 'tuần', qty: W, unitPrice: 8_000_000 },
    { group: 'Nhân công', item: 'Lập trình backend & cơ sở dữ liệu – Hà Văn Nhân', unit: 'tuần', qty: W, unitPrice: 6_000_000 },
    { group: 'Nhân công', item: 'Kiểm thử & đảm bảo chất lượng (QA) – Nguyễn Xuân Tiến', unit: 'tuần', qty: W, unitPrice: 5_000_000 },

    // Hạ tầng cloud: thuê 4 tháng (12/2026 – 03/2027, gồm tháng bảo hành sau nghiệm thu) cho máy chủ ứng dụng (2 máy), CSDL, Redis/MQTT;
    // môi trường staging/kiểm thử tải 3 tháng (12/2026 – 02/2027).
    { group: 'Hạ tầng cloud', item: 'Máy chủ ứng dụng cloud (4 vCPU, 8 GB RAM) × 2 máy', unit: 'máy-tháng', qty: 8, unitPrice: 1_800_000 },
    { group: 'Hạ tầng cloud', item: 'PostgreSQL managed kèm sao lưu tự động', unit: 'tháng', qty: 4, unitPrice: 2_500_000 },
    { group: 'Hạ tầng cloud', item: 'Redis cache và MQTT broker', unit: 'tháng', qty: 4, unitPrice: 1_200_000 },
    { group: 'Hạ tầng cloud', item: 'Môi trường staging và kiểm thử tải', unit: 'tháng', qty: 3, unitPrice: 1_500_000 },
    { group: 'Hạ tầng cloud', item: 'Tên miền, chứng chỉ SSL, CDN', unit: 'gói', qty: 1, unitPrice: 3_500_000 },

    // Thiết bị IoT/NFC
    { group: 'Thiết bị IoT/NFC', item: 'Đầu đọc NFC gắn cổng check-in', unit: 'chiếc', qty: 10, unitPrice: 2_800_000 },
    { group: 'Thiết bị IoT/NFC', item: 'Cảm biến đếm người (hồng ngoại/3D) cho cửa và khu vực', unit: 'chiếc', qty: 8, unitPrice: 4_500_000 },
    { group: 'Thiết bị IoT/NFC', item: 'Beacon BLE xác định khu vực và gian hàng', unit: 'chiếc', qty: 20, unitPrice: 450_000 },
    { group: 'Thiết bị IoT/NFC', item: 'Thẻ NFC (NTAG213) cho khách VIP và nhân sự', unit: 'thẻ', qty: 1000, unitPrice: 8_000 },
    { group: 'Thiết bị IoT/NFC', item: 'Gateway IoT và bộ phát Wi-Fi tại địa điểm', unit: 'bộ', qty: 4, unitPrice: 3_500_000 },
    { group: 'Thiết bị IoT/NFC', item: 'Máy tính bảng Android dùng cho check-in', unit: 'chiếc', qty: 6, unitPrice: 4_200_000 },

    // Bản quyền & dịch vụ
    { group: 'Bản quyền & dịch vụ', item: 'SMS brandname và email giao dịch (gửi vé, nhắc lịch)', unit: 'gói', qty: 1, unitPrice: 12_000_000 },
    { group: 'Bản quyền & dịch vụ', item: 'Dịch vụ bản đồ (Map API)', unit: 'tháng', qty: 4, unitPrice: 1_000_000 },
    { group: 'Bản quyền & dịch vụ', item: 'Dịch vụ AI API (dự báo, tóm tắt, trợ lý hỏi đáp)', unit: 'tháng', qty: 4, unitPrice: 2_500_000 },
    { group: 'Bản quyền & dịch vụ', item: 'Phí tích hợp cổng thanh toán', unit: 'gói', qty: 1, unitPrice: 5_000_000 },
    { group: 'Bản quyền & dịch vụ', item: 'Bản quyền công cụ thiết kế và phát triển (Figma, IDE)', unit: 'tài khoản', qty: 3, unitPrice: 2_400_000 },

    // Đào tạo
    { group: 'Đào tạo', item: 'Biên soạn và in tài liệu hướng dẫn sử dụng', unit: 'bộ', qty: 30, unitPrice: 150_000 },
    { group: 'Đào tạo', item: 'Buổi đào tạo Ban tổ chức và quản trị hệ thống', unit: 'buổi', qty: 2, unitPrice: 3_000_000 },
    { group: 'Đào tạo', item: 'Buổi đào tạo nhân sự/TNV sử dụng màn check-in', unit: 'buổi', qty: 2, unitPrice: 2_000_000 },

    // Quản lý dự án
    { group: 'Quản lý dự án', item: 'Công cụ quản lý công việc và tài liệu (Jira/Notion)', unit: 'tháng', qty: 4, unitPrice: 1_200_000 },
    { group: 'Quản lý dự án', item: 'Khảo sát, đi lại, họp với khách hàng', unit: 'lần', qty: 8, unitPrice: 800_000 },
    { group: 'Quản lý dự án', item: 'Văn phòng phẩm, in ấn hồ sơ, nghiệm thu', unit: 'gói', qty: 1, unitPrice: 3_000_000 },
  ],
}

export const lineAmount = (l) => l.qty * l.unitPrice

/** Tổng các dòng chi phí (chưa gồm dự phòng). */
export const budgetSubtotal = () => BUDGET.lines.reduce((s, l) => s + lineAmount(l), 0)

/** Tổng dự toán = tổng các dòng × (1 + dự phòng), làm tròn đến nghìn đồng. */
export const budgetTotal = () => Math.round((budgetSubtotal() * (100 + BUDGET.contingencyPct)) / 100 / 1000) * 1000

/** Chi phí dự phòng (phần chênh giữa tổng dự toán và tổng các dòng, khớp với số đã làm tròn). */
export const budgetContingency = () => budgetTotal() - budgetSubtotal()

/** Tổng theo nhóm, giữ thứ tự xuất hiện. */
export function budgetByGroup() {
  const map = new Map()
  for (const l of BUDGET.lines) map.set(l.group, (map.get(l.group) ?? 0) + lineAmount(l))
  return [...map].map(([group, amount]) => ({ group, amount }))
}
