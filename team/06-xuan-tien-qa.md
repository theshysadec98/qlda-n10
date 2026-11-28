# Nguyễn Xuân Tiến — QA / Tester Engineer

## Vai trò

Lập kế hoạch và kịch bản kiểm thử; viết kịch bản giả lập dữ liệu check-in QR/NFC và cảm biến IoT; viết test tự động API;
kiểm thử chức năng, hiệu năng giờ cao điểm (JMeter); chuẩn bị kịch bản và hỗ trợ khách hàng UAT.

## Hạng mục WBS

**Làm chính**

| Mã | Công việc | Thời gian | Trạng thái |
|---|---|---|---|
| 1.5 | Kế hoạch kiểm thử và giả lập dữ liệu | 23–25/11/2026 | Hoàn thành |
| 2.2 | Khảo sát nhân sự/TNV và quy trình check-in | 24–27/11/2026 | Hoàn thành |
| 2.4 | Khảo sát hạ tầng địa điểm và thiết bị IoT/NFC | 26–29/11/2026 | Hoàn thành |
| 3.3 | Đặc tả use case: Check-in, Nhân sự, IoT & Thiết bị | 01–03/12/2026 | Hoàn thành |
| 4.6 | Thiết kế test case | 05–09/12/2026 | Hoàn thành |
| 5.6 | Kiểm thử prototype và quay video demo | 08–10/12/2026 | Hoàn thành (video: nhóm quay) |
| 6.11 | Viết test tự động cho API (unit, integration, contract) | từ 10/12/2026 | Đang làm |

**Review:** 3.5 (ma trận phân quyền), 4.5 (thiết kế IoT/NFC), 5.4 (prototype Vé/Check-in), 6.4 (backend Check-in).

**Còn kế hoạch:** 7.1 (kiểm thử tích hợp, hồi quy), 7.2 (hiệu năng JMeter, bảo mật), 8.2 (lắp đặt thiết bị tại địa điểm).

## Sản phẩm trong repo

| Phần | Đường dẫn |
|---|---|
| Bộ giả lập IoT, NFC, AI | `2.San_pham/smart-event-web/src/simulators/` |
| Contract test (5 kịch bản × mock và API thật) | `2.San_pham/smart-event-web/src/api/contract/contract.test.ts` |
| Test giao diện (Vitest + Testing Library) | `*.test.ts(x)` trong `smart-event-web/src/` |
| Script demo 6 bước + chụp ảnh (`--api http` để chạy trên backend) | `smart-event-web/scripts/demo-screenshots.mjs`, ảnh ở `tools/screenshots/` |
| Hạ tầng integration test backend (Testcontainers PostgreSQL) | `smart-event-api/src/test/java/vn/nhom10/smartevent/support/` |
| Unit test và integration test backend | `smart-event-api/src/test/java/...` (`*Test.java`, `*IT.java`) |
| Test case trong báo cáo | Báo cáo mục 6.5 và 7.4 (kế hoạch quản lý chất lượng) |

Chạy: web `npm run test`; backend `./mvnw -B verify` (cần Docker). Contract test trên backend thật cần backend đang chạy (xem `2.San_pham/README.md`).

## Nắm để trình bày

- **Số liệu test:** frontend 465 test / 60 file (hồ sơ ghi "hơn 440"); backend 293 unit test (48 lớp) và 343 integration test (27 lớp) — hồ sơ ghi "hơn 290" và "hơn 340"; contract test 5 kịch bản chạy trên cả mock và backend thật.
- **Ưu tiên kiểm thử:** check-in (hợp lệ, quét lại bị chặn, sai sự kiện, vé huỷ), phân quyền theo role và phạm vi dữ liệu, ngân sách, dữ liệu rỗng.
- **Integration test chạy trên PostgreSQL thật** do Docker tự bật khi chạy test, không dùng DB giả.
- **Mỗi test có cấu trúc Given / When / Then.**
- **Phần chưa làm:** kiểm thử tải JMeter, bảo mật, UAT với khoảng 200 khách là giai đoạn 7 (kế hoạch).

## Câu hỏi có thể gặp

- *Contract test để làm gì?* — Bảo đảm frontend ở chế độ mock và chế độ http cho cùng kết quả (số liệu, lỗi, quyền).
- *Kiểm thử check-in trùng giữa hai cổng thế nào?* — `CheckInConcurrencyIT` gửi các yêu cầu song song cho cùng vé, chỉ một yêu cầu thành công.
- *Dữ liệu IoT lấy từ đâu?* — Bộ giả lập phía FE sinh số đo và đẩy vào `POST /iot/readings`; thiết bị thật để giai đoạn 6.7.

## Việc còn lại trước khi nộp

- **Quay video demo** theo kịch bản 6 bước, tải lên (YouTube không công khai hoặc Drive), gửi link cho Bình điền vào báo cáo mục 9.1 và slide.
