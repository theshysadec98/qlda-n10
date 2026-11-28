# Nguyễn Xuân Phúc — BA & UI/UX Designer

## Vai trò

Khảo sát nghiệp vụ tổ chức sự kiện (Ban tổ chức, nhân sự/TNV, nhà tài trợ, nhà cung cấp); xây dựng use case và đặc tả;
thiết kế wireframe, UI kit và prototype giao diện cho 6 role.

## Hạng mục WBS

**Làm chính (đã xong)**

| Mã | Công việc | Thời gian | Kết quả |
|---|---|---|---|
| 2.1 | Khảo sát Ban tổ chức (bộ câu hỏi, phỏng vấn, phác thảo wireframe luồng chính) | 23–26/11/2026 | Biên bản phỏng vấn |
| 2.5 | Tổng hợp tài liệu yêu cầu, xác nhận phạm vi với khách hàng | 27–29/11/2026 | SRS v1 |
| 3.1 | Biểu đồ use case tổng quát (6 role, 13 phân hệ + Quản trị) | 30/11–01/12/2026 | Sơ đồ use case |
| 3.2 | Đặc tả use case: Sự kiện, Chương trình, Người tham dự, Vé | 30/11–02/12/2026 | Đặc tả use case |
| 4.4 | Thiết kế wireframe và UI kit | 03–05/12/2026 | Wireframe + UI kit |

**Review:** 2.2 (khảo sát check-in), 2.3 (khảo sát đối tác), 3.4 (đặc tả NCC/Tài trợ/Ngân sách/AI), 4.6 (test case),
5.3 (prototype Tổng quan/Sự kiện/Chương trình), 5.7 (hồ sơ quản lý dự án).

**Còn kế hoạch:** 6.8 (tích hợp AI thật và cổng thanh toán), 6.10 (UI chi tiết), 9.1 (tài liệu HDSD), 9.2 (đào tạo).

## Sản phẩm trong repo

| Sản phẩm | Đường dẫn |
|---|---|
| Khảo sát, phân tích, đặc tả 6 use case chính | Báo cáo phần VI mục 6.1–6.2; nguồn `tools/office/content/report/p06-analysis.mjs` |
| Sơ đồ use case | `tools/office/diagrams/usecase-operations.svg`, `usecase-partners-admin.svg` |
| Thiết kế giao diện (ảnh prototype trong báo cáo) | Báo cáo mục 6.3; `tools/screenshots/` (17 ảnh) |
| UI kit — component dùng chung | `2.San_pham/smart-event-web/src/components/` (PageHeader, StatCard, DataTable, EmptyState, StatusBadge, SimulatedBadge…) và `src/components/ui` (shadcn/ui) |
| Spec sản phẩm | `docs/2026-11-23-smart-event-design.md` |

## Nắm để trình bày

- **6 role và 13 phân hệ** (gom 5 cụm: Kế hoạch & Chương trình; Người tham dự, Vé & Check-in; Nhân sự, NCC & Tài trợ; Ngân sách & Đánh giá; IoT, AI & Phân tích).
- **Quy tắc nghiệp vụ chính** bạn đã đặc tả: hạn mức vé, cửa sổ mở/đóng bán, mã giảm giá (ví dụ `TECH20` giảm 20%), phát hiện trùng phòng/trùng giờ giữa các phiên.
- **Kịch bản demo 6 bước** (sự kiện "Vietnam Tech Summit 2026", vé `VTS-DEMO-01`): tạo sự kiện → mua vé QR → check-in → Tổng quan/IoT → cổng đối tác → đánh giá và NPS.
- **Nguyên tắc UI:** bố cục quản trị theo role (menu chỉ hiện phân hệ được phép), màn check-in và vé QR tối ưu cho điện thoại, danh sách rỗng luôn có EmptyState, nhãn "Mô phỏng" cho phần giả lập.

## Câu hỏi có thể gặp

- *Use case nào quan trọng nhất?* — Check-in tại cổng: mục tiêu dưới 5 giây/khách, chặn vé đã dùng, sai sự kiện, đã huỷ.
- *Làm sao xác nhận yêu cầu với khách hàng?* — SRS v1 được khách hàng xác nhận ngày 29/11/2026 (WBS 2.5).
- *Thiết kế cho 6 role thế nào mà không rối?* — Một khung giao diện chung, ma trận phân quyền quyết định menu, route và nút thao tác.

## Việc còn lại trước khi nộp

- Đọc lại mục 6.1–6.2 báo cáo, đối chiếu với prototype (chạy `npm run dev` trong `smart-event-web`, đăng nhập lần lượt 6 role).
- Hỗ trợ Tiến quay video demo theo đúng kịch bản 6 bước.
