# Việc nhóm cần làm trước khi nộp (Nhóm 10 – SmartEvent)

Mọi chỗ chưa có thông tin được đánh dấu `[cần điền]` (chữ) hoặc `[chèn ảnh]` (ảnh). Nội dung gốc nằm trong
`tools/office/content/` (sửa ở đó rồi `npm run build` + `npm run check` trong `tools/office`, xem mục 4); nếu chỉ điền
tay thì mở thẳng file Word và gõ vào chỗ đánh dấu.

## 1. Các chỗ `[cần điền]` / `[chèn ảnh]` trong hồ sơ

### 1.1. Báo cáo `1.Bao_cao/Nhom_10_Bao_cao.docx` (22 chỗ)

| # | Vị trí | Cần điền | Nguồn trong content |
|---|---|---|---|
| 1 | Trang bìa, dòng "TRƯỜNG:" | Tên trường | `content/report/front.mjs` (hàm `cover`) |
| 2 | Trang bìa, dòng "KHOA:" | Tên khoa | `front.mjs` |
| 3 | Trang bìa, "Mã học phần: ... · Lớp: ..." (2 chỗ) | Mã học phần, lớp | `front.mjs` |
| 4 | Trang bìa, "Giảng viên hướng dẫn:" | Họ tên giảng viên | `front.mjs` |
| 5 | Trang bìa, bảng thành viên, cột MSSV (6 chỗ) | MSSV của 6 thành viên | `front.mjs` |
| 6 | Mục 1.2.1 "Thành viên tham gia tích cực (đề xuất cộng điểm)" | Danh sách thành viên đề xuất cộng điểm | `content/report/p01.mjs` |
| 7 | Mục 1.2.2 "Thành viên không tham gia" | Danh sách thành viên không tham gia (nếu không có thì ghi "Không có") | `p01.mjs` |
| 8 | Mục 1.3, đoạn mở đầu, "thành viên tham dự: ..." | 4 thành viên dự họp lần 1 | `content/team.mjs` (`MEETINGS[0].participants`) |
| 9 | Mục 1.3, Bảng 3, dòng buổi họp lần 2: Thời gian, Hình thức, Tham dự (3 chỗ) | Giờ họp, hình thức, số người tham dự lần 2 | `team.mjs` (`MEETINGS[1]`) |
| 10 | Mục 1.3, Bảng 3, dòng lần 2, cột Nội dung chính | Nội dung chi tiết buổi họp lần 2 | `team.mjs` (`MEETINGS[1].agenda`) |
| 11 | Mục 1.3, Bảng 3, dòng "Sau đó" | Các buổi họp tiếp theo (nếu có) | `team.mjs` (`LATER_MEETINGS`) |
| 12 | Mục 1.3, "Kết luận chính của buổi họp lần 1", gạch đầu dòng 1 | Cách xác nhận với thành viên vắng mặt | `team.mjs` (`MEETINGS[0].conclusions`) |
| 13 | Mục 1.3, cuối mục, khung "[chèn ảnh]" dưới "Hình 1. Ảnh chụp màn hình buổi họp trực tuyến lần 1 (20/11/2026)" | Ảnh chụp buổi họp Google Meet | `content/report/kit.mjs` (khung ảnh) |
| 14 | Mục 9.1 "Danh mục sản phẩm nộp", dòng "Video thử nghiệm phần mềm của nhóm" | Link video demo | `content/report/p09.mjs` |

(Bìa gồm 11 chỗ: 1 trường, 1 khoa, 2 mã học phần/lớp, 1 giảng viên, 6 MSSV; cộng 11 chỗ ở 1.2–1.3 và 9.1.)

### 1.2. Biên bản họp lần 1 `4.Tai_lieu_khac/Group_10_Bien_ban_hop_Lan1.docx` (3 chỗ)

| # | Vị trí | Cần điền |
|---|---|---|
| 1 | Mục 2 "NGÀY HỌP", dòng "Thành viên tham dự:" | Tên 4/6 thành viên có mặt (hiện ghi "Đầy đủ 4/6 thành viên") |
| 2 | Mục 4 "HÌNH ẢNH / VIDEOS", khung "[chèn ảnh]" | Ảnh chụp màn hình buổi họp Google Meet 20/11/2026 |
| 3 | Mục 5 "KẾT LUẬN", gạch đầu dòng 1: "...thành viên vắng mặt được thông báo qua nhóm chat và xác nhận [cần điền]" | Cách/thời điểm thành viên vắng mặt xác nhận |

Sau khi sửa tay, nhớ để số liệu và tên trong biên bản khớp với báo cáo (mục 1.3 và Hình 1).

### 1.3. Slide `3.Slide/Nhom_10_Slide.pptx` và bảng `2.San_pham/Nhom_10_Phan_cong.xlsx`

Không còn `[cần điền]` / `[chèn ảnh]`. Việc còn lại với slide: slide "Sản phẩm nộp" ghi "Video thử nghiệm phần mềm – Quay theo
kịch bản demo 6 bước"; sau khi quay xong, thêm link video vào dòng này (sửa `tools/office/content/slides/s-result.mjs`
hoặc gõ tay trong PowerPoint).

## 2. Việc nhóm phải làm (không tự động hoá được)

0. **Biên bản họp tuần lần 2 (29/11) và lần 3 (05/12)** đã sinh sẵn ở `4.Tai_lieu_khac/Group_10_Bien_ban_hop_Lan2.docx` và `..._Lan3.docx` (nội dung rà soát/việc cần làm lấy từ WBS, bảng "Biên bản họp" trong `Nhom_10_Phan_cong.xlsx`). Nhóm điền tay: giờ họp, hình thức, người dự, vướng mắc, ảnh họp; lần 3 là bản nháp soạn trước ngày họp, sửa lại theo thực tế. Sinh lại: `node build-weekly-minutes.mjs` trong `tools/office` (sẽ ghi đè phần đã điền tay).
1. **Buổi họp lần 2** (kế hoạch cuối tuần 28–29/11/2026): điền thời gian, hình thức, người tham dự, nội dung chi tiết
   (mục 1.1 #9, #10); lập biên bản lần 2 nếu giảng viên yêu cầu (Bảng 3 đang ghi "Biên bản: nhóm bổ sung") và nộp vào
   `4.Tai_lieu_khac/`.
2. **Thông tin trang bìa**: trường, khoa, mã học phần, lớp, giảng viên, MSSV của 6 thành viên (mục 1.1 #1–#5).
3. **Cộng điểm / không tham gia**: cả nhóm thống nhất danh sách ở mục 1.2.1 và 1.2.2 của báo cáo (mục 1.1 #6, #7).
4. **Ảnh họp**: chụp màn hình buổi họp lần 1 (và lần 2 nếu thêm) rồi chèn vào Hình 1 của báo cáo và mục 4 của biên bản.
5. **Quay video demo** theo kịch bản 6 bước (`2.San_pham/smart-event-web/README.md`, mục demo; ảnh tham chiếu trong
   `tools/screenshots/`), tải lên (YouTube chế độ không công khai hoặc Google Drive), rồi điền link ở báo cáo mục 9.1 và
   slide "Sản phẩm nộp".
6. **Cập nhật mục lục báo cáo**: mở `Nhom_10_Bao_cao.docx` trong Word, chọn Ctrl+A rồi nhấn F9 (chọn "Update entire table" nếu
   hỏi). Mục lục, danh mục hình/bảng và số trang chỉ chính xác sau bước này; sau đó lưu lại (Ctrl+S) hoặc xuất PDF.
7. **Chạy thử slide trong PowerPoint một lần** (F5 từ đầu đến cuối): kiểm tra ký hiệu "₫", chữ tiếng Việt có dấu, hình sơ
   đồ, không bị tràn chữ. Nếu "₫" hiển thị lỗi font thì đổi font ô/hộp đó sang Arial hoặc Calibri.
8. **Đối chiếu tiến độ thực tế các hạng mục 6.x với việc nhóm đã làm thật.** Các ngày "Tiến độ thực tế ghi nhận" của WBS
   6.1–6.5, 6.9, 6.11 là số liệu **dựng lại (ước đoán), chưa phải ngày thực tế đã xác nhận** (ví dụ 6.1: 05–07/12/2026; 6.2: 08–09/12; 6.3: 09–10/12; 6.4: 08–10/12; 6.5, 6.9, 6.11 đang làm từ
   09–10/12) được dựng lại từ lịch sử git (các commit ngày 23/11 và 25/11/2026, commit đầu tiên của backend 23/11,
   prototype 25/11). Nếu thực tế khác, sửa `actual: [...]` của từng dòng trong `tools/office/content/plan.mjs`
   (và ghi chú/nhận xét liên quan), rồi build lại: số hạng mục xong, SPI/CPI (EVM) và slide sẽ tự cập nhật; chạy
   `node --test` để các test ràng buộc ngày vẫn xanh.
9. **Xác nhận hoặc thay giờ tăng ca (OVERTIME).** Số giờ tăng ca trong EVM (báo cáo mục 4.3: Hoàng 40, Nhân 40, Đạt 24,
   Tiến 24) là **ước tính** theo khối lượng hạng mục làm sớm, không phải bảng chấm công. Đối chiếu với bảng chấm công thật;
   nếu khác, sửa hằng `OVERTIME.entries` trong `tools/office/content/evm.mjs` rồi build lại (`npm run build` trong
   `tools/office`) và chạy `node --test`.
10. Mở lại cả 4 file sau khi sửa tay, đọc lướt một lượt để chắc không còn `[cần điền]` / `[chèn ảnh]`
   (xem mục 4: lệnh kiểm tra).

## 3. Cách chạy toàn bộ sản phẩm

Xem `2.San_pham/README.md`: chạy riêng giao diện (chế độ `mock`: `cd smart-event-web; npm install; npm run dev`, mở
http://localhost:5173) hoặc full-stack (Docker Desktop + JDK 21: `docker compose up -d --wait`, `mvnw spring-boot:run`
ở `smart-event-api`, rồi web ở chế độ `http`). Kiểm thử: web `npm run test && npm run typecheck && npm run lint && npm run build`;
backend `./mvnw -B verify` (cần Docker đang chạy; trên máy mặc định Java 8 phải đặt `JAVA_HOME` trỏ JDK 21).

## 4. Sinh lại hồ sơ, kiểm tra và đóng gói

```powershell
cd tools/office
npm install                      # lần đầu
npm run build                    # sinh lại 4 file Office từ content/
npm run check                    # phải in "PASS" và exit code 0
node --test                      # test của bộ công cụ
```

Đóng gói bài nộp (zip `..\QLDAPM_Nhom_10.zip`, loại `docs/`, `tools/`, `.git/`, `.superpowers/`, `node_modules`, `dist`, `target`):
làm theo `tools/PACKAGING.md` (lệnh `robocopy` + `tar.exe` và bước kiểm tra file zip). Lưu ý: `npm run build` ghi đè 4 file
Office, nên mọi chỗ đã điền tay trong Word/PowerPoint sẽ mất nếu chạy lại; hoặc điền vào `content/` rồi build, hoặc chỉ build
một lần trước khi điền tay.
