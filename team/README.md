# Phân công thành viên — Nhóm 10 (SmartEvent)

Thư mục này dành riêng cho nhóm, **không nộp** (đã loại khỏi gói nộp trong `tools/PACKAGING.md`).
Mỗi thành viên có một file mô tả phần việc của mình trong dự án. Nội dung khớp với bảng phân công `2.San_pham/Nhom_10_Phan_cong.xlsx`,
WBS trong báo cáo (mục 3 và 5) và nguồn số liệu `tools/office/content/plan.mjs`. Mọi số liệu tính **tại ngày báo cáo 10/12/2026**.

| Thành viên | Vai trò | File |
|---|---|---|
| Bùi Thị Thanh Bình | Project Manager | [01-thanh-binh-pm.md](01-thanh-binh-pm.md) |
| Nguyễn Xuân Phúc | BA & UI/UX Designer | [02-xuan-phuc-ba-uiux.md](02-xuan-phuc-ba-uiux.md) |
| Lương Duy Đạt | Frontend Developer | [03-duy-dat-frontend.md](03-duy-dat-frontend.md) |
| Lý Minh Hoàng | Tech Lead / Backend Engineer | [04-minh-hoang-techlead.md](04-minh-hoang-techlead.md) |
| Hà Văn Nhân | Backend & Database Engineer | [05-van-nhan-backend-db.md](05-van-nhan-backend-db.md) |
| Nguyễn Xuân Tiến | QA / Tester Engineer | [06-xuan-tien-qa.md](06-xuan-tien-qa.md) |

## Cách dùng

1. Đọc file của mình: phần **Hạng mục WBS** là những việc bạn đứng tên (người làm chính và người review).
2. Mở các file/thư mục trong phần **Sản phẩm trong repo** và chạy thử phần của mình (lệnh ở `2.San_pham/README.md`).
3. Học thuộc phần **Nắm để trình bày** và **Câu hỏi có thể gặp**: khi bảo vệ, mỗi người tự trình bày phần mình.
4. Làm các việc ở mục **Việc còn lại** trước khi nộp (danh sách chung: `tools/TODO-nhom.md`).

## Bức tranh chung (để ai cũng trả lời được)

- **Đề tài:** Hệ thống Quản lý Sự kiện Thông minh – SmartEvent, khách hàng giả định *Công ty CP Tổ chức Sự kiện Ánh Dương*.
- **Thời gian:** 20/11/2026 → 26/02/2027 (14 tuần, 10 giai đoạn, nghỉ Tết 06–14/02/2027). Báo cáo giữa kỳ tại 10/12/2026.
- **Phạm vi:** 6 role (Quản trị, Ban tổ chức, Nhân sự/TNV, Người tham dự, Nhà tài trợ, Nhà cung cấp), 13 phân hệ nghiệp vụ + Quản trị.
- **Sản phẩm đã có:**
  - Frontend `2.San_pham/smart-event-web` — React + Vite + TypeScript, 15 thư mục tính năng, hơn 440 test (Vitest).
  - Backend `2.San_pham/smart-event-api` — Spring Boot 3.4 / Java 21, modular monolith REST, PostgreSQL 16 + Flyway,
    69 endpoint, 14 phân hệ, 7 migration, hơn 290 unit test và hơn 340 integration test.
  - Frontend chạy được 2 chế độ: `mock` (dữ liệu trong trình duyệt) và `http` (gọi backend thật).
- **Thay đổi lớn:** CR-01 (04/12/2026) đổi kiến trúc từ gateway + gRPC + Redis + MQTT sang modular monolith REST.
- **Chi phí:** BAC 824.230.000 ₫. EVM tại 10/12: PV 115,3 tr, EV 167,1 tr, AC 145,75 tr, SPI 1,45, CPI 1,15.
- **Giai đoạn 1–5 hoàn thành, giai đoạn 6 đang làm**, giai đoạn 7–10 là kế hoạch.

## Lưu ý chung

- Phần nào **mô phỏng** thì nói rõ là mô phỏng: chạm NFC, cảm biến IoT, AI (theo quy tắc), thanh toán. Quét QR bằng camera là thật.
- Giai đoạn 7–10 (UAT, triển khai, đào tạo, nghiệm thu) **chưa làm**, chỉ là kế hoạch — không nói là đã làm.
- Ngày thực tế các hạng mục 6.x và giờ tăng ca trong EVM là số **ước tính**; nhóm cần xác nhận (xem `tools/TODO-nhom.md` mục 8–9).
