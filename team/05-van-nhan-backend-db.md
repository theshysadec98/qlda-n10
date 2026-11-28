# Hà Văn Nhân — Backend & Database Engineer

## Vai trò

Thiết kế cơ sở dữ liệu (ERD) cho Sự kiện, Phiên, Vé, Người tham dự, Check-in, Nhân sự, Nhà cung cấp, Tài trợ, Ngân sách, Thiết bị IoT;
migration Flyway; xây dựng API nghiệp vụ; tối ưu truy vấn (projection, chỉ mục, khoá dòng).

## Hạng mục WBS

**Làm chính**

| Mã | Công việc | Thời gian | Trạng thái |
|---|---|---|---|
| 1.4 | Phác thảo ERD bản đầu | 21–27/11/2026 | Hoàn thành |
| 4.2 | Hoàn thiện ERD và thiết kế CSDL (khoá, chỉ mục, ràng buộc, Flyway) | 01–05/12/2026 | Hoàn thành |
| 4.3 | Thiết kế API contract (OpenAPI khớp interface API của frontend) | 04–08/12/2026 | Hoàn thành |
| 6.2 | Phân hệ Sự kiện, Chương trình, Người tham dự | 08–09/12/2026 | Hoàn thành |
| 6.3 | Phân hệ Vé và đơn hàng (khoá dòng chống bán quá vé) | 09–10/12/2026 | Hoàn thành |
| 6.5 | Phân hệ Nhân sự, NCC, Tài trợ, Ngân sách, Đánh giá, IoT và AI mô phỏng | từ 10/12/2026 | Đang làm |

**Review:** 1.3 (base backend), 3.2 (đặc tả Sự kiện/Vé), 4.1 (kiến trúc), 5.2 (API mô phỏng FE), 6.1 (nền tảng backend), 6.11 (test API).

**Còn kế hoạch:** 8.3 (chuyển dữ liệu, đưa vào vận hành, trực hypercare).

## Sản phẩm trong repo — `2.San_pham/smart-event-api/`

| Phần | Đường dẫn |
|---|---|
| Migration Flyway (V0–V6) | `src/main/resources/db/migration/` |
| ERD | `tools/office/diagrams/erd-ticketing.mmd`, `erd-operations.mmd`, `erd-partners-finance.mmd` |
| Sự kiện, mốc, công việc Kanban | `src/main/java/vn/nhom10/smartevent/event/` |
| Chương trình (phiên, phòng, diễn giả, trùng lịch) | `program/` |
| Người tham dự (phân nhóm, nhập danh sách) | `attendee/` |
| Vé, đơn hàng, mã giảm giá | `ticketing/` |
| Nhân sự, NCC, Tài trợ, Ngân sách, Đánh giá | `staff/`, `vendor/`, `sponsor/`, `budget/`, `feedback/` |
| AI mô phỏng theo quy tắc | `analytics/` (đối chiếu kết quả với FE qua file golden `ai-golden.json`) |

## Nắm để trình bày

- **CSDL:** PostgreSQL 16, 7 migration Flyway; FK đầy đủ, chỉ mục cho cột lọc (`event_id`, `vendor_id`…), unique cho mã vé (không phân biệt hoa thường) và `(event_id, code)` của mã giảm giá.
- **Truy vấn:** luôn projection (mẫu `XxxRow extends XxxFields`), không query trong vòng lặp — gom id rồi truy vấn một lần.
- **Bán vé:** kiểm tra cửa sổ bán ("Chưa mở bán", "Đã đóng bán"), hạn mức ("Hết vé"), mã giảm giá ("Mã giảm giá không hợp lệ"); khoá dòng loại vé để không bán quá vé cuối.
- **Hợp đồng API:** JSON camelCase giống kiểu dữ liệu của FE, ngày giờ ISO-8601 có offset, tiền là số nguyên VND, lỗi theo ProblemDetail với thông báo tiếng Việt.
- **Dữ liệu mẫu:** dùng chung một file `seed.json` xuất từ FE; khi nạp, mọi mốc ngày được dời theo ngày hiện tại.

## Câu hỏi có thể gặp

- *Vì sao PostgreSQL mà không MongoDB?* — Dữ liệu quan hệ chặt (sự kiện–vé–đơn hàng–check-in), cần transaction và khoá dòng.
- *Làm sao tránh hai người mua vé cuối cùng?* — Khoá dòng `PESSIMISTIC_WRITE` (SELECT … FOR UPDATE) trên loại vé trong cùng transaction tạo đơn; có `PurchaseConcurrencyIT`, `TicketTypeLockIT`.
- *Đổi schema thế nào khi đã có dữ liệu?* — Thêm migration mới (V7…), không sửa migration đã chạy.

## Việc còn lại trước khi nộp

- Đọc lại mục 6.3 (ERD) và 6.4.2 (backend) trong báo cáo; chạy `./mvnw -B verify` và thử vài endpoint trên Swagger UI.
