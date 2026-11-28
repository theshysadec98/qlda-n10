# Bùi Thị Thanh Bình — Project Manager

## Vai trò

Quản lý phạm vi, tiến độ, chi phí và rủi ro; phân rã WBS và backlog; đầu mối với khách hàng, tổ chức UAT và nghiệm thu;
thiết lập không gian quản lý công việc; thư ký cuộc họp; tổng hợp báo cáo dự án.

## Hạng mục WBS

**Làm chính (đã xong)**

| Mã | Công việc | Thời gian | Kết quả |
|---|---|---|---|
| 1.1 | Họp khởi động dự án (thư ký) | 20/11/2026 | Biên bản họp lần 1 |
| 1.2 | Lập kế hoạch tổng thể và WBS | 21–27/11/2026 | Kế hoạch dự án, bảng phân công |
| 2.3 | Khảo sát nhà tài trợ và nhà cung cấp | 25–28/11/2026 | Tổng hợp nhu cầu đối tác |
| 3.4 | Đặc tả use case: Nhà cung cấp, Tài trợ, Ngân sách, Đánh giá, Phân tích & AI | 01–03/12/2026 | Đặc tả use case |
| 5.7 | Hoàn thiện hồ sơ quản lý dự án | 06–10/12/2026 | Báo cáo tại 10/12/2026 |

**Review:** 1.5 (kế hoạch kiểm thử), 2.1 (khảo sát Ban tổ chức), 2.5 (SRS), 3.1 (use case tổng quát), 6.5 (phân hệ nghiệp vụ backend).

**Còn kế hoạch:** 6.12 và 7.5 (giám sát tiến độ/rủi ro, họp tuần), 7.4 (UAT), 10.1 (nghiệm thu), 10.2 (đóng dự án).

## Sản phẩm trong repo

| Sản phẩm | Đường dẫn |
|---|---|
| Báo cáo (73 trang) | `1.Bao_cao/Nhom_10_Bao_cao.docx` |
| Bảng phân công / WBS / Gantt / EVM | `2.San_pham/Nhom_10_Phan_cong.xlsx` |
| Slide thuyết trình (12 slide) | `3.Slide/Nhom_10_Slide.pptx` |
| Biên bản họp lần 1 | `4.Tai_lieu_khac/Group_10_Bien_ban_hop_Lan1.docx` |
| Nguồn nội dung hồ sơ | `tools/office/content/` — `team.mjs` (dự án, thành viên, họp), `plan.mjs` (giai đoạn, WBS, CR), `budget.mjs`, `evm.mjs`, `risks.mjs` |
| Các phần báo cáo | `tools/office/content/report/p01`–`p05`, `p07`, `p08`, `p09`, `p10` |
| Danh sách việc nhóm, đóng gói | `tools/TODO-nhom.md`, `tools/PACKAGING.md` |

Sửa hồ sơ: sửa trong `tools/office/content/` rồi `cd tools/office; npm run build; npm run check`.

## Nắm để trình bày

- **Kế hoạch:** 10 giai đoạn trong 14 tuần (20/11/2026 → 26/02/2027), nghỉ Tết 06–14/02/2027; WBS 53 hạng mục, mỗi hạng mục có người làm, người review, ngày review.
- **Chi phí:** BAC 824.230.000 ₫ (nhân công, hạ tầng cloud, thiết bị IoT/NFC, bản quyền & dịch vụ, dự phòng).
- **EVM tại 10/12/2026:** PV 115.300.000, EV 167.085.714, AC 145.750.000 (đã gồm 30.450.000 tăng ca ước tính).
  SPI 1,45 (nhanh hơn kế hoạch vì backend làm sớm), CPI 1,15, EAC 854.680.000, VAC −30.450.000.
- **Kiểm soát thay đổi:** CR-01 ngày 04/12/2026 — đổi kiến trúc sang modular monolith REST; bạn và đại diện khách hàng duyệt. Không đổi phạm vi, tiến độ, dự toán.
- **Rủi ro:** quy trình, thang điểm xác suất × ảnh hưởng, ba nhóm rủi ro và ma trận (báo cáo phần VIII).
- **Giao tiếp:** họp lần 1 20/11/2026 (Google Meet, 22h00–23h30, 4/6 người), họp lần 2 cuối tuần 28–29/11/2026.

## Câu hỏi có thể gặp

- *SPI > 1 có hợp lý không?* — Có: các hạng mục backend 6.1–6.4 bắt đầu sớm sau khi thiết kế được duyệt, nên EV vượt PV. Đổi lại phải tăng ca, nên AC tăng và VAC âm đúng bằng chi phí tăng ca.
- *Vì sao đổi kiến trúc giữa chừng?* — Đội 6 người, 14 tuần, quy mô sự kiện mẫu không cần nhiều dịch vụ; một ứng dụng dễ test và triển khai hơn. Đã đi qua quy trình CR-01.
- *Làm sao biết thành viên làm đúng hạn?* — Mỗi hạng mục WBS có người review và ngày review; theo dõi qua họp tuần và bảng phân công.

## Việc còn lại trước khi nộp

- Điền `[cần điền]` ở bìa, mục 1.2–1.3 báo cáo và biên bản (danh sách người dự họp lần 1, nội dung họp lần 2, cộng điểm).
- Chèn ảnh họp, link video demo; cập nhật mục lục (Word: Ctrl+A, F9); chạy thử slide.
- Xác nhận ngày thực tế 6.x và giờ tăng ca với cả nhóm (`tools/TODO-nhom.md` mục 8–9).
