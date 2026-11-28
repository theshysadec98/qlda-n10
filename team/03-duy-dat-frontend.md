# Lương Duy Đạt — Frontend Developer

## Vai trò

Dựng base project frontend; phát triển prototype 13 phân hệ; xây lớp API để chuyển từ dữ liệu mô phỏng sang backend thật; tích hợp API.

## Hạng mục WBS

**Làm chính**

| Mã | Công việc | Thời gian | Trạng thái |
|---|---|---|---|
| 5.1 | Khởi tạo base frontend (Vite + React + TS strict, Tailwind, shadcn/ui, router) | 25–27/11/2026 | Hoàn thành |
| 5.2 | Lớp API mô phỏng, dữ liệu mẫu, đăng nhập demo 6 role | 28/11–02/12/2026 | Hoàn thành |
| 5.3 | Prototype Tổng quan, Sự kiện & Kế hoạch, Chương trình | 02–04/12/2026 | Hoàn thành |
| 5.4 | Prototype Người tham dự, Vé, Check-in | 03–07/12/2026 | Hoàn thành |
| 5.5 | Prototype Nhân sự, NCC, Tài trợ, Ngân sách, Đánh giá, IoT, Phân tích & AI; áp ma trận phân quyền | 05–09/12/2026 | Hoàn thành |
| 6.9 | Kết nối frontend với backend thật (client HTTP, chế độ mock/http) | từ 09/12/2026 | Đang làm |

**Review:** 4.4 (wireframe, UI kit), 5.6 (kiểm thử prototype, video demo).

**Còn kế hoạch:** 7.3 (sửa lỗi sau kiểm thử).

## Sản phẩm trong repo — `2.San_pham/smart-event-web/`

| Phần | Đường dẫn |
|---|---|
| Khung ứng dụng, router, guard theo phân hệ | `src/app/` (`routes/moduleRoutes.tsx`) |
| 15 thư mục tính năng | `src/features/` — dashboard, events, program, attendees, tickets, checkin, staff, vendors, sponsors, budget, feedback, iot, analytics, admin, auth |
| Interface API + query key | `src/api/types.ts`, `src/api/queryKeys.ts` |
| API mô phỏng (localStorage, seed theo ngày) | `src/api/mock/` |
| Client HTTP gọi backend | `src/api/http/` (gắn JWT, đổi ProblemDetail → thông báo lỗi) |
| Quy tắc nghiệp vụ thuần | `src/lib/domain/` (checkin, budget, program, feedback, iot, format) |
| Phân quyền phía giao diện | `src/lib/permissions.ts` |
| Phiên đăng nhập | `src/stores/session.ts` |

Chạy: `npm install; npm run dev` (mock, http://localhost:5173). Chế độ backend: đặt `VITE_API_MODE=http`, `VITE_API_BASE_URL` (xem `2.San_pham/README.md`).
Kiểm tra: `npm run test; npm run typecheck; npm run lint; npm run build`.

## Nắm để trình bày

- **Stack:** React 19 + Vite + TypeScript strict, Tailwind v4, shadcn/ui, TanStack Query/Table, Zustand, React Hook Form + Zod, Recharts, html5-qrcode.
- **Một interface `Api`, hai cài đặt:** `mock` (chạy offline trong trình duyệt) và `http` (gọi Spring Boot). Đổi bằng biến môi trường, giao diện không đổi.
- **Cấu trúc mỗi tính năng:** `routes.tsx`, `hooks.ts` (useQuery/useMutation), `pages/`, `components/`, logic thuần ở `lib.ts` có test riêng.
- **Check-in:** quét QR bằng camera điện thoại (thật), nhập mã tay, chạm NFC (mô phỏng); kết quả hợp lệ / đã check-in / sai sự kiện / đã huỷ.
- **IoT:** bản đồ mật độ khu cập nhật mỗi 3 giây; từ 70% là "Đông", từ 90% là "Quá tải".
- **Test:** 60 file, 465 test Vitest (hồ sơ ghi "hơn 440").

## Câu hỏi có thể gặp

- *Vì sao làm mock trước?* — Để prototype chạy độc lập khi backend chưa xong; khi backend có thì chỉ thêm `src/api/http`, không sửa giao diện.
- *Phân quyền phía FE có đủ không?* — Không; FE chỉ ẩn menu/nút. Backend kiểm tra lại cùng ma trận (có test so khớp hai bên).
- *Realtime làm thế nào?* — Polling 3 giây với TanStack Query cho nhóm query IoT/check-in, chưa cần WebSocket.

## Việc còn lại trước khi nộp

- Chạy cả hai chế độ (mock và http) một lượt theo kịch bản demo 6 bước; hỗ trợ Tiến quay video.
