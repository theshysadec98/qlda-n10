# Thiết kế: Hệ thống Quản lý Sự kiện Thông minh (Smart Event) — Nhóm 10

Ngày: 2026-11-23 · Trạng thái: chờ duyệt

## 1. Mục đích và lý do

Folder `QLDAPM_Nhom_10` là bộ hồ sơ bài tập lớn môn **Quản lý dự án phần mềm**. Nội dung demo hiện tại viết cho đề tài *Smart Port* (cảng biển). Đề tài thật của nhóm là **phần mềm quản lý sự kiện thông minh**. Hệ thống tích hợp AI, QR/NFC, IoT và phân tích dữ liệu, hỗ trợ quản lý: kế hoạch, chương trình, người tham dự, vé, check-in, nhân sự, nhà cung cấp, tài trợ, ngân sách và đánh giá sự kiện.

Cần làm hai việc:
1. **Viết lại toàn bộ hồ sơ QLDA** (báo cáo, phân công, slide, biên bản họp) theo đề tài mới, đủ mọi vai trò và đầu việc của dự án.
2. **Thiết kế và dựng prototype web** (React) bấm được, dùng dữ liệu giả, demo đủ mọi role. Prototype dùng để thuyết trình và quay video nộp bài (mục IX trong báo cáo).

Người dùng yêu cầu prototype phải có **code chuyên nghiệp, gọn gàng**: cấu trúc rõ, nhất quán, không rối và không over-engineer.

## 2. Mục tiêu / Không làm / Thất bại nếu

**Mục tiêu**
- 4 file hồ sơ có nội dung hoàn chỉnh về Smart Event, khớp nhau (tên dự án, thành viên, mốc thời gian, phân hệ, con số ngân sách).
- Prototype chạy được bằng `npm install && npm run dev`, có đủ 6 role và 13 phân hệ (mục 5), luồng demo chính chạy trơn tru.
- Kiến trúc frontend sẵn sàng thay mock API bằng backend Spring Boot thật: chỉ đổi lớp `api/`, không sửa UI.

**Không làm**
- Không viết backend thật (Spring Boot, PostgreSQL, MQTT). Backend chỉ được **mô tả** trong tài liệu thiết kế của báo cáo.
- Không kết nối AI, cổng thanh toán hay thiết bị IoT thật. Tất cả đều mô phỏng có kiểm soát và ghi rõ trên UI là "mô phỏng".
- Không làm đa ngôn ngữ. UI chỉ có tiếng Việt.
- Không có xác thực thật. Đăng nhập bằng cách chọn tài khoản demo theo role.

**Thất bại nếu** (dù chạy được)
- Hồ sơ còn sót chữ "cảng", "container", "tàu" hoặc tên giả "Nguyễn Văn A".
- Hồ sơ mâu thuẫn với nhau hoặc mâu thuẫn với prototype (ví dụ báo cáo nói 5 role, app có 6 role).
- Code prototype là đống component khổng lồ, logic trộn trong JSX, kiểu `any` khắp nơi.
- Đang demo mà gặp lỗi màn hình trắng, hoặc dữ liệu rỗng ở màn hình nào đó.

## 3. Ràng buộc

- Thành viên giữ nguyên 6 người và vai trò theo biên bản họp lần 1:
  | Thành viên | Vai trò |
  |---|---|
  | Bùi Thị Thanh Bình | PM |
  | Nguyễn Xuân Phúc | BA & UI/UX Designer |
  | Lương Duy Đạt | Frontend Developer |
  | Lý Minh Hoàng | Tech Lead / Backend Engineer |
  | Hà Văn Nhân | Backend & Database Engineer |
  | Nguyễn Xuân Tiến | QA / Tester Engineer |
- Tech stack ghi trong hồ sơ giữ như biên bản: Spring Boot, React/Next.js + TailwindCSS, PostgreSQL, Redis, WebSocket/MQTT, Docker, GitHub. Prototype dùng React + Vite (hồ sơ ghi là "prototype frontend", phù hợp với stack).
- Mốc thời gian: họp lần 1 ngày 20/11/2026; hạn giai đoạn 1 là 18h00 ngày 27/11/2026; hạn nộp toàn bộ là 10/12/2026 (xem 7.1).
- Máy làm việc: Windows, có Node v24, không có Python. Việc sửa file Office phải làm bằng Node hoặc .NET.
- Phải giữ định dạng và style của các file template gốc (trang bìa, mục lục, heading, bảng).

## 4. Các hướng đã cân nhắc

| Hướng | Đánh đổi | Kết quả |
|---|---|---|
| A. HTML + Tailwind CDN + JS thuần | Không cần cài đặt, khó lỗi khi demo; nhưng không tái sử dụng được và khó giữ code gọn khi có nhiều màn hình | Không chọn |
| **B. React + Vite + TypeScript + Tailwind** | Khớp stack FE, code có cấu trúc, dùng làm base FE được; nhưng phải `npm install` | **Người dùng chọn** |
| C. Chỉ có ảnh mockup | Nhanh nhất; nhưng không có gì để demo và không quay được video | Loại |

## 5. Phạm vi sản phẩm

### 5.1 Role (6 role) — đề xuất của Claude
| Role | Dùng để làm gì |
|---|---|
| **Quản trị hệ thống (Admin)** | Quản lý người dùng và phân quyền, quản lý thiết bị IoT/NFC, xem nhật ký hệ thống |
| **Ban tổ chức (Organizer)** | Tạo sự kiện, lập kế hoạch, chương trình; quản lý vé, người tham dự, nhân sự, nhà cung cấp, tài trợ, ngân sách; xem phân tích và AI |
| **Nhân sự / Tình nguyện viên (Staff)** | Xem ca làm và nhiệm vụ; **check-in** khách bằng quét QR (camera) hoặc chạm NFC (mô phỏng); báo sự cố |
| **Người tham dự (Attendee)** | Xem sự kiện, đăng ký, mua vé (thanh toán mô phỏng), nhận vé QR, xây lịch cá nhân, nhận gợi ý phiên từ AI, gửi đánh giá |
| **Nhà tài trợ (Sponsor)** | Xem gói tài trợ và quyền lợi, tiến độ thực hiện quyền lợi, số lượt ghé gian hàng (đếm qua quét QR hoặc IoT), tải báo cáo hiệu quả |
| **Nhà cung cấp (Vendor)** | Xem hợp đồng và đơn hàng, lịch giao/lắp đặt, cập nhật trạng thái, theo dõi thanh toán |

Diễn giả không phải role đăng nhập, mà là dữ liệu trong phân hệ Chương trình.

### 5.2 Phân hệ (13) và role được dùng
| # | Phân hệ | Chức năng chính trong prototype | Role |
|---|---|---|---|
| 1 | Dashboard | KPI theo role: vé bán, check-in realtime, ngân sách, mật độ khu, cảnh báo | Tất cả (nội dung khác nhau) |
| 2 | Sự kiện & Kế hoạch | Danh sách sự kiện, wizard tạo sự kiện, mốc (milestone), bảng công việc Kanban, timeline dạng Gantt đơn giản | Organizer |
| 3 | Chương trình | Agenda theo ngày/phòng, phiên, diễn giả, phát hiện trùng phòng/giờ | Organizer (sửa), Attendee (xem, thêm vào lịch) |
| 4 | Người tham dự | Danh sách, lọc, chi tiết, nhập/xuất CSV (mô phỏng), phân nhóm | Organizer |
| 5 | Vé | Loại vé, giá, hạn mức, mã giảm giá, đơn hàng; vé QR của khách | Organizer, Attendee |
| 6 | Check-in | Quét QR bằng camera (`html5-qrcode`) + nhập mã thủ công + nút "chạm thẻ NFC" mô phỏng; kiểm tra vé hợp lệ/đã dùng/sai sự kiện; bộ đếm realtime | Staff, Organizer |
| 7 | Nhân sự | Danh sách nhân sự/TNV, ca làm, phân công vị trí, chấm công qua check-in | Organizer, Staff (xem của mình) |
| 8 | Nhà cung cấp | Danh bạ NCC, hợp đồng, đơn hàng, trạng thái giao, đánh giá NCC | Organizer, Vendor (của mình) |
| 9 | Tài trợ | Gói (Kim cương/Vàng/Bạc), pipeline tài trợ, quyền lợi và tiến độ | Organizer, Sponsor (của mình) |
| 10 | Ngân sách | Dự toán theo hạng mục, thực chi, thu (vé + tài trợ), chênh lệch, cảnh báo vượt ngân sách | Organizer |
| 11 | Đánh giá | Khảo sát sau sự kiện, NPS, đánh giá từng phiên; AI tóm tắt phản hồi | Attendee (gửi), Organizer (xem) |
| 12 | IoT & Thiết bị | Bản đồ khu vực với mật độ người, nhiệt độ, trạng thái cổng NFC; số liệu cập nhật vài giây một lần (mô phỏng); cảnh báo quá tải | Admin, Organizer |
| 13 | Phân tích & AI | Biểu đồ đăng ký theo thời gian, tỉ lệ check-in, doanh thu; AI dự báo lượng khách, gợi ý phân bổ nhân sự, trợ lý hỏi đáp (chatbot mô phỏng) | Organizer, Admin |
| — | Quản trị | Người dùng, role, nhật ký | Admin |

### 5.3 Luồng demo chính (dùng để quay video và kịch bản kiểm thử)
1. Organizer tạo sự kiện "Vietnam Tech Summit 2026", thêm loại vé, chương trình, ngân sách.
2. Attendee đăng ký, mua vé và nhận vé QR, thêm phiên vào lịch cá nhân theo gợi ý AI.
3. Staff mở màn hình check-in, quét QR của Attendee, hệ thống báo hợp lệ; quét lại lần nữa thì báo "đã check-in". Chạm NFC mô phỏng.
4. Dashboard và IoT của Organizer cập nhật số check-in và mật độ khu; có cảnh báo quá tải và AI gợi ý điều thêm nhân sự.
5. Sponsor xem lượt ghé gian hàng; Vendor cập nhật trạng thái giao hàng.
6. Attendee gửi đánh giá; Organizer xem NPS và bản AI tóm tắt; ngân sách thể hiện thu chi cuối cùng.

## 6. Thiết kế prototype

### 6.1 Stack (quyết định của Claude)
- Vite + React 18 + **TypeScript strict**
- Tailwind CSS + **shadcn/ui** (Radix): bộ component nhất quán, chỉ thêm component nào thực sự dùng
- React Router (data router), cấu trúc route theo role, có route guard
- **TanStack Query** gọi một lớp `api/` (mock) để UI không biết dữ liệu là giả
- Zustand: chỉ dùng cho phiên đăng nhập (user, role) và UI state toàn cục
- React Hook Form + Zod cho form; schema Zod dùng chung cho kiểu dữ liệu
- Recharts (biểu đồ), lucide-react (icon), `qrcode.react` (tạo QR), `html5-qrcode` (quét QR), date-fns
- Vitest + Testing Library: test logic nghiệp vụ (kiểm tra vé khi check-in, tính ngân sách, phát hiện trùng lịch, quyền theo role)
- ESLint + Prettier

### 6.2 Cấu trúc thư mục (feature-based)
```
2.San_pham/smart-event-web/
  src/
    app/            # router, providers, layout (sidebar/topbar theo role)
    components/ui/  # shadcn primitives
    components/     # component dùng chung (DataTable, StatCard, PageHeader, EmptyState…)
    features/<module>/   # mỗi phân hệ: pages/, components/, hooks (useXxxQuery), schema.ts
    api/            # client interface + mock implementation (in-memory, có độ trễ, lưu localStorage, nút reset dữ liệu)
    mocks/seed/     # dữ liệu mẫu tiếng Việt, tạo bằng hàm cố định (deterministic)
    lib/            # utils thuần: format tiền VND/ngày, permissions, domain rules
    simulators/     # IoT ticker, NFC, AI responder — tách riêng và ghi rõ là mô phỏng
```
Quy tắc: page chỉ ghép component; logic nghiệp vụ nằm ở `lib/` hoặc hook; không gọi mock trực tiếp từ component; mỗi file ≤ ~250 dòng; không dùng `any`.

### 6.3 Phân quyền
Có một ma trận `permissions.ts` (role → quyền theo phân hệ/hành động). Sidebar, route guard và nút hành động đều đọc chung ma trận này. Đây cũng là nguồn cho bảng phân quyền trong báo cáo.

### 6.4 Giao diện
- Bố cục quản trị: sidebar trái (theo role), topbar có bộ chọn sự kiện, chuyển role demo, thông báo.
- Màn hình Check-in và Vé của khách tối ưu cho điện thoại; các màn còn lại tối ưu desktop nhưng không vỡ trên mobile.
- Có light mode; dark mode nếu kịp làm (không bắt buộc).
- Trang đăng nhập demo: 6 thẻ role, bấm vào là vào app.

### 6.5 Dữ liệu mẫu
Có 2–3 sự kiện (1 đang diễn ra, 1 sắp diễn ra, 1 đã kết thúc để có dữ liệu đánh giá). Khoảng 300 người tham dự, 8 loại vé, 20 phiên, 30 nhân sự, 10 NCC, 6 nhà tài trợ, ngân sách khoảng 2 tỷ VND. Mọi màn hình đều có dữ liệu.

## 7. Hồ sơ QLDA

Tất cả nội dung đều thống nhất với mục 5 và mục 3.

| File | Việc cần làm |
|---|---|
| `4.Tai_lieu_khac/Group_10_Bien_ban_hop_Lan1.docx` | Đổi nghiệp vụ sang Smart Event: mô tả nhiệm vụ của từng vai trò, phạm vi các phân hệ, phân công giai đoạn 1 (ERD cho các thực thể Sự kiện, Phiên, Vé, Người tham dự, Check-in, Nhân sự, NCC, Tài trợ, Ngân sách, Thiết bị IoT); bỏ phần giả lập Smart Gate OCR, thay bằng giả lập dữ liệu check-in QR/NFC và cảm biến IoT. Giữ nguyên ngày giờ và thành viên. |
| `1.Bao_cao/Nhom_10_Bao_cao.docx` | Viết đủ 10 phần: giới thiệu nhóm, phân công, quá trình họp; tổng quan dự án (mục tiêu, phạm vi, các bên liên quan); kế hoạch tổng thể (WBS, lịch, mốc); dự toán chi phí (nhân công, hạ tầng, thiết bị IoT/NFC, dự phòng); nhân lực; triển khai (khảo sát → phân tích: use case, đặc tả → thiết kế: kiến trúc, ERD, giao diện → lập trình → kiểm thử → triển khai → đào tạo); giám sát (nhật ký); rủi ro (ma trận xác suất × ảnh hưởng, phương án ứng phó); sản phẩm nộp; kết quả và hướng mở rộng. Có hình: use case, kiến trúc, ERD, ảnh chụp prototype. |
| `2.San_pham/Nhom_10_Phan_cong.xlsx` | Bảng WBS theo các cột có sẵn (STT, công việc, chi tiết, người thực hiện, người review, ngày bắt đầu, ngày review, ngày kết thúc, trạng thái, ghi chú), đủ 6 người, khớp lịch trong báo cáo. |
| `3.Slide/Nhom_10_Slide.pptx` | Điền nội dung cho 10 slide có sẵn (giữ theme), thêm slide demo/kiến trúc nếu cần. |

Cách sửa file (quyết định của Claude): dùng script Node đọc template gốc, giữ style và thay phần nội dung. Hình (use case, ERD, kiến trúc) vẽ bằng Mermaid hoặc SVG rồi xuất PNG để chèn vào. Script để ngoài folder nộp bài. Trước khi ghi đè sẽ backup file gốc.

### 7.1 Đã chốt với người dùng (23/11/2026)
- **Hạn nộp:** toàn bộ hồ sơ + prototype hoàn thành trước **10/12/2026** (tạm thời). Ngày 27/11 vẫn là mốc review giai đoạn 1 như biên bản.
- **Cách kể dự án:** dự án thương mại với **khách hàng giả định** (một công ty tổ chức sự kiện đặt hàng). Dự án có hợp đồng, dự toán, triển khai, đào tạo, nghiệm thu; đội dự án là 6 thành viên Nhóm 10.
- **Dòng thời gian dự án (quyết định của Claude):** dự án kéo dài khoảng 14 tuần, từ 20/11/2026 đến khoảng cuối 02/2027. Báo cáo là **báo cáo tại thời điểm 10/12/2026**. Khởi động, khảo sát, phân tích, thiết kế, prototype ghi "Hoàn thành" hoặc "Đang làm". Lập trình backend, kiểm thử hệ thống, triển khai, đào tạo, nghiệm thu ghi "Kế hoạch", trình bày dưới dạng kế hoạch và mẫu biên bản. Báo cáo, xlsx và slide phải khớp nhau về các mốc này.
- **Biên bản họp:** hiện chỉ có lần 1, chỉ sửa lần 1. **Không** tạo biên bản lần 2 (nhóm sẽ họp cuối tuần 28–29/11 rồi tự ghi). Báo cáo phần I ghi 1 buổi họp đã diễn ra, buổi kế tiếp ghi là dự kiến.
- **Tham dự / cộng điểm:** dòng "Tình trạng tham dự" giữ "4/6", phần tên người tham dự để `[cần điền]`. Mục cộng điểm và không tham gia trong báo cáo để `[cần điền]`.
- **Trang bìa, ảnh họp:** để `[cần điền]` / `[chèn ảnh]`. Đây là ngoại lệ được phép so với điều kiện "thất bại nếu còn placeholder" (điều kiện đó chỉ áp dụng cho tên giả và nội dung cảng biển).

## 8. Để builder tự quyết
- Màu sắc, chi tiết layout từng màn hình trong khuôn khổ mục 6.4.
- Nội dung dữ liệu mẫu cụ thể.
- Con số dự toán chi tiết (miễn tổng hợp lý và khớp giữa báo cáo, slide, xlsx).
- Thứ tự dựng các phân hệ.
