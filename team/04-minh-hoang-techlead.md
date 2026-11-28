# Lý Minh Hoàng — Tech Lead / Backend Engineer

## Vai trò

Thiết kế kiến trúc hệ thống (modular monolith Spring Boot, REST API, PostgreSQL); quản lý mã nguồn GitHub; dựng base backend
và môi trường Docker; chuẩn hoá coding convention; phụ trách xác thực, phân quyền, check-in và tích hợp IoT/NFC; review code.

## Hạng mục WBS

**Làm chính**

| Mã | Công việc | Thời gian | Trạng thái |
|---|---|---|---|
| 1.3 | Khởi tạo mã nguồn và môi trường (repo, convention, base backend, Docker Compose) | 23–27/11/2026 | Hoàn thành |
| 3.5 | Ma trận phân quyền và yêu cầu phi chức năng | 02–04/12/2026 | Hoàn thành |
| 4.1 | Thiết kế kiến trúc tổng thể (đề xuất CR-01) | 01–04/12/2026 | Hoàn thành |
| 4.5 | Thiết kế tích hợp IoT/NFC (MQTT, check-in offline) | 05–09/12/2026 | Hoàn thành |
| 6.1 | Nền tảng backend, xác thực JWT và phân quyền, nhật ký thao tác | 05–07/12/2026 | Hoàn thành |
| 6.4 | Phân hệ Check-in (khoá dòng chống check-in trùng) | 08–10/12/2026 | Hoàn thành |

**Review:** 1.1, 1.2, 1.4 (ERD), 2.4, 3.3, 4.2 (CSDL), 4.3 (API contract), 5.1, 5.5, 6.2, 6.3, 6.9 — tức review code backend của Nhân và kết nối API của Đạt.

**Còn kế hoạch:** 6.6 (mua thiết bị IoT/NFC), 6.7 (tích hợp thiết bị thật), 8.1 (hạ tầng production), 9.3 (chuyển giao kỹ thuật).

## Sản phẩm trong repo — `2.San_pham/smart-event-api/`

| Phần | Đường dẫn |
|---|---|
| Build, Spotless (palantir), Maven Wrapper | `pom.xml`, `mvnw` |
| PostgreSQL 16 local | `docker-compose.yml` (cổng 127.0.0.1:5433) |
| Bảo mật: JWT, Role, ma trận Permissions, Scope | `src/main/java/vn/nhom10/smartevent/common/security/` |
| Lỗi ProblemDetail, hằng số, tiện ích ngày | `common/error/`, `common/Constants.java`, `common/time/` |
| Đăng nhập demo, người dùng, nhật ký | `admin/` (AuthController, AuthService, AuditService…) |
| Check-in | `checkin/` |
| IoT (nhận số đo, giới hạn 60 bản ghi/thiết bị) | `iot/` |
| Nạp seed, dời mốc ngày, reset dữ liệu demo | `system/` |
| Hướng dẫn chạy full-stack | `2.San_pham/README.md`, `smart-event-api/README.md` |
| Sơ đồ kiến trúc, triển khai, sequence check-in | `tools/office/diagrams/architecture.svg`, `deployment.svg`, `checkin-sequence.mmd` |
| Spec backend | `docs/2026-11-23-smart-event-backend-design.md` |

Chạy: `docker compose up -d --wait` rồi `./mvnw spring-boot:run`; Swagger UI ở profile dev. Kiểm tra: `./mvnw -B verify`
(cần Docker; trên Windows nếu lỗi Testcontainers thêm `-Djdk.net.unixdomain.tmpdir=C:\Windows\Temp`).

## Nắm để trình bày

- **Kiến trúc:** Spring Boot 3.4 / Java 21 modular monolith, prefix REST `/api/v1`, 14 phân hệ, mỗi phân hệ Controller → Service → Repository. Controller chỉ map và kiểm quyền; Service không gọi Repository của phân hệ khác.
- **Bảo mật:** `POST /api/v1/auth/demo-login` cấp JWT HS256 (Nimbus). `authorizeHttpRequests` + `requestMatchers`, chỉ auth/health/swagger public. Ma trận Permissions sao y FE, có test so khớp. Scope "fail-closed": nhà cung cấp/nhà tài trợ chỉ thấy dữ liệu của mình (id ngoài phạm vi → 403).
- **Check-in:** khoá dòng `PESSIMISTIC_WRITE` trên vé để hai cổng quét cùng lúc chỉ một lần thành công; vé không hợp lệ trả 200 `{ok:false, reason}`.
- **Chuẩn code:** Spotless chạy ở `verify`; không query trong vòng lặp, luôn projection, không chuỗi ma thuật, ngày tháng qua tiện ích chung theo `Asia/Ho_Chi_Minh`.
- **CR-01:** bạn đề xuất đổi từ gateway + gRPC + Redis + MQTT sang monolith REST; MQTT/WebSocket/Redis để dành cho tích hợp thiết bị thật (6.7).

## Câu hỏi có thể gặp

- *Monolith có mở rộng được không?* — Chia package theo phân hệ, phụ thuộc một chiều; khi cần có thể tách phân hệ thành service.
- *Chống bán quá vé / check-in trùng?* — Khoá dòng trong transaction và advisory lock khi sinh mã vé; có `CheckInConcurrencyIT`, `PurchaseConcurrencyIT` chạy song song.
- *Secret JWT?* — Repo chỉ có khoá dev/test; môi trường thật bắt buộc đặt `SMARTEVENT_JWT_SECRET`, không có mặc định.

## Việc còn lại trước khi nộp

- Chạy lại `./mvnw -B verify` và demo full-stack trước buổi bảo vệ; mời thành viên vào repo GitHub (Settings → Collaborators).
