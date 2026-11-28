# SmartEvent — Hệ thống Quản lý Sự kiện Thông minh (prototype)

Prototype giao diện web của **Hệ thống Quản lý Sự kiện Thông minh – SmartEvent**, xây dựng cho khách hàng giả định
**Công ty CP Tổ chức Sự kiện Ánh Dương**. Sự kiện demo chính: **Vietnam Tech Summit 2026**.

Ứng dụng có đủ 13 phân hệ (Tổng quan, Sự kiện & Kế hoạch, Chương trình, Người tham dự, Vé, Check-in, Nhân sự,
Nhà cung cấp, Tài trợ, Ngân sách, Đánh giá, IoT & Thiết bị, Phân tích & AI) cùng trang Quản trị, phân quyền theo
6 vai trò. Mặc định toàn bộ dữ liệu là dữ liệu mẫu lưu trong trình duyệt (localStorage); có thể chuyển sang backend
Spring Boot thật bằng `VITE_API_MODE=http` (xem [Chạy với backend thật](#chạy-với-backend-thật)).

Công nghệ: Vite + React 19 + TypeScript (strict), Tailwind CSS v4 + shadcn/ui (Radix), React Router, TanStack Query,
Zustand, React Hook Form + Zod, Recharts, `qrcode.react`, `html5-qrcode`, date-fns; kiểm thử bằng Vitest +
Testing Library; Playwright để chạy luồng demo và chụp màn hình.

## Yêu cầu

- **Node.js ≥ 20** (đã kiểm tra với Node 24) và npm.
- Trình duyệt Chrome/Edge/Firefox bản mới. Quét QR bằng camera cần `localhost` hoặc HTTPS.

## Cài đặt và chạy

```bash
npm install            # cài thư viện
npm run dev            # chạy bản phát triển tại http://localhost:5173
npm run build && npm run preview   # build bản production rồi chạy thử tại http://localhost:4173
npm run test           # chạy toàn bộ unit/component test (Vitest)
npm run typecheck      # kiểm tra kiểu TypeScript
npm run lint           # oxlint
npm run screenshots    # build, chạy luồng demo 6 bước bằng Playwright và lưu ảnh vào ../../tools/screenshots/
```

`npm run screenshots` là script dành cho nhóm phát triển (chụp ảnh cho báo cáo/slide), không phải tính năng của ứng dụng.
Lần đầu chạy cần cài trình duyệt cho Playwright: `npx playwright install chromium`.
Script tự build, tự mở `vite preview` ở cổng 4317 rồi tắt khi xong; dùng `npm run screenshots -- --no-build`
để bỏ bước build (dùng lại `dist/` do lần chạy trước của script build cùng chế độ), `npm run screenshots -- --out <thư mục>` để lưu ảnh vào thư mục khác,
`npm run screenshots -- --api http` để chạy trên backend thật (xem [Chạy với backend thật](#chạy-với-backend-thật)). Mỗi bước có kiểm tra nội dung, sai ở đâu script dừng và báo rõ bước đó.

## Tài khoản demo

Trang đăng nhập có 6 thẻ vai trò, bấm vào thẻ để đăng nhập (không cần mật khẩu). Có thể đổi vai trò ngay trên
thanh trên cùng.

| Vai trò           | Người dùng demo                      | Thử gì                                                                          |
| ----------------- | ------------------------------------ | ------------------------------------------------------------------------------- |
| Quản trị hệ thống | Trần Quốc Bảo                        | Người dùng, ma trận phân quyền, nhật ký; thiết bị IoT                           |
| Ban tổ chức       | Nguyễn Thu Hà                        | Tạo sự kiện, chương trình, vé, nhân sự, đối tác, ngân sách, IoT, phân tích & AI |
| Nhân sự / TNV     | Phạm Minh Khôi                       | Màn hình check-in (QR / nhập mã / chạm NFC), ca làm                             |
| Người tham dự     | Lê Hoàng Anh                         | Mua vé, vé QR, lịch cá nhân theo gợi ý AI, gửi đánh giá                         |
| Nhà tài trợ       | Đặng Quang Huy (TechNova Việt Nam)   | Gói tài trợ, tiến độ quyền lợi, lượt ghé gian hàng                              |
| Nhà cung cấp      | Vũ Thanh Tùng (Sonic Stage Việt Nam) | Hợp đồng, lịch giao hàng, cập nhật trạng thái                                   |

Dữ liệu dùng khi demo:

- **Mã vé demo: `VTS-DEMO-01`** — vé của Lê Hoàng Anh. Ở màn Check-in chọn tab **Nhập mã**, gõ mã này: lần đầu báo
  "Check-in thành công", lần hai báo "Vé đã được check-in".
- **Mã giảm giá: `TECH20`** — giảm 20% khi mua vé Vietnam Tech Summit 2026.
- Kết quả đánh giá (NPS, AI tóm tắt) có sẵn ở sự kiện đã kết thúc **Lễ hội Âm nhạc Mùa Thu 2026** (chọn ở ô sự kiện
  trên thanh trên cùng).

## Kịch bản demo 6 bước

1. **Ban tổ chức** tạo sự kiện bằng wizard 3 bước; xem kế hoạch (Kanban công việc, mốc, timeline), chương trình,
   vé và ngân sách của Vietnam Tech Summit 2026.
2. **Người tham dự** mua vé (mã `TECH20`), nhận vé QR ở "Vé của tôi", thêm phiên do AI gợi ý vào lịch cá nhân.
3. **Nhân sự** mở Check-in, nhập `VTS-DEMO-01` → hợp lệ; nhập lại → "Vé đã được check-in"; thử "Chạm thẻ" NFC.
4. **Ban tổ chức** thấy số check-in tăng ở Tổng quan; trang IoT cập nhật mật độ mỗi 3 giây và báo **Quá tải** khi
   sảnh đón tiếp vượt 90% (thường trong khoảng 10–30 giây); Phân tích & AI gợi ý điều thêm nhân sự.
5. **Nhà tài trợ** xem lượt ghé gian hàng; **Nhà cung cấp** bấm "Cập nhật trạng thái" một đợt giao hàng.
6. **Người tham dự** gửi đánh giá; **Ban tổ chức** xem NPS và bản AI tóm tắt, ngân sách thể hiện cân đối thu chi.

Lưu ý: mỗi tab trình duyệt đang mở (quản trị, ban tổ chức, nhân sự) đều chạy bộ mô phỏng IoT riêng nên số đo xen kẽ nhau; muốn demo gọn, chỉ mở một tab như vậy.

`npm run screenshots` chạy đúng kịch bản trên và lưu 17 ảnh (`01-login` … `15-admin-permissions` ở 1440×900,
`16-mobile-checkin`, `17-mobile-ticket` ở 375×812).

## Dữ liệu demo

- Dữ liệu mẫu được sinh cố định (deterministic) theo ngày hiện tại: Vietnam Tech Summit 2026 luôn "đang diễn ra"
  hôm nay, vì vậy demo chạy được vào bất kỳ ngày nào.
- **Dữ liệu tự làm mới mỗi ngày**: khi sang ngày mới, ứng dụng sinh lại dữ liệu; thao tác demo của ngày hôm trước
  (vé đã mua, check-in, đánh giá…) không được giữ.
- Muốn làm lại từ đầu trong ngày: menu người dùng (góc phải trên) → **"Đặt lại dữ liệu demo"** (chế độ http: chỉ
  Quản trị hệ thống / Ban tổ chức).
- Dữ liệu trong localStorage bị hỏng hoặc từ phiên bản cũ sẽ tự được sinh lại, không làm trắng màn hình.

## Tính năng mô phỏng

Các tính năng dưới đây chạy bằng quy tắc/ngẫu nhiên có kiểm soát ngay trên trình duyệt và đều gắn nhãn
**"Mô phỏng"** trên giao diện:

- **AI**: gợi ý phiên theo sở thích, dự báo lượng khách, gợi ý phân bổ nhân sự theo mật độ, tóm tắt phản hồi,
  trợ lý hỏi đáp (`src/simulators/ai.ts`).
- **IoT**: cảm biến đếm người và nhiệt độ theo khu vực, cập nhật 3 giây/lần, cảnh báo quá tải; có nút tạm dừng
  (`src/simulators/iot.ts`).
- **NFC**: chọn thẻ mẫu và "Chạm thẻ" thay cho đầu đọc thật (`src/simulators/nfc.ts`).
- **Thanh toán**: nút "Thanh toán (mô phỏng)" phát hành vé ngay, không qua cổng thanh toán.

Quét QR bằng camera là thật (`html5-qrcode`); máy không có camera hoặc chặn quyền camera thì dùng "Nhập mã" hoặc
"Chạm NFC".

## Cấu trúc thư mục

```
smart-event-web/
├─ scripts/demo-screenshots.mjs   # (dev) chạy luồng demo bằng Playwright, chụp ảnh; phần chung/các bước ở scripts/demo/
├─ src/
│  ├─ api/            # lớp truy cập dữ liệu: types.ts (interface Api), queryKeys.ts, mock/, http/, contract/, index.ts
│  ├─ app/            # router, layout (sidebar, topbar), guard theo vai trò, provider, trang lỗi/403
│  ├─ components/     # component dùng chung (PageHeader, StatCard, DataTable, EmptyState…) và ui/ (shadcn)
│  ├─ domain/         # mô hình dữ liệu bằng Zod (Event, Ticket, CheckIn…)
│  ├─ features/<phân hệ>/  # mỗi phân hệ: routes.tsx, hooks.ts, lib.ts, pages/, components/
│  ├─ lib/            # quy tắc nghiệp vụ thuần (domain/), phân quyền (permissions.ts), CSV, định dạng tiền/ngày
│  ├─ mocks/          # sinh dữ liệu mẫu (seed/) và bộ sinh số ngẫu nhiên cố định
│  ├─ simulators/     # mô phỏng AI / IoT / NFC
│  ├─ stores/         # Zustand: phiên đăng nhập, sự kiện đang chọn
│  └─ test/           # tiện ích test (renderWithProviders, demoUser…)
└─ vite.config.ts     # cấu hình build (tách vendor chunk) và Vitest
```

## Kiến trúc lớp `api/`

Giao diện không gọi dữ liệu trực tiếp. Mọi trang đọc/ghi qua TanStack Query (`features/*/hooks.ts`), các hook này
gọi đối tượng `api` export từ `src/api/index.ts`. `api` tuân theo interface **`Api`** trong `src/api/types.ts`
(nhóm theo phân hệ: `events`, `tickets`, `checkins`, `iot`, `ai`, …; lỗi là `Error` có thông báo tiếng Việt). Có hai
bản cài đặt, chọn lúc build bằng `VITE_API_MODE`:

- `mock` (mặc định) — `src/api/mock/`: dữ liệu trong bộ nhớ, lưu localStorage; thay đổi được phát tới UI qua
  `subscribeToDataChanges`.
- `http` — `src/api/http/`: gọi REST API của [`smart-event-api`](../smart-event-api/README.md) (`client.ts` gắn token
  Bearer, chuyển `ProblemDetail` thành `ApiError` có thông báo tiếng Việt; `resources/*.ts` mỗi nhóm `Api` một file).
  Đăng nhập demo qua `src/api/auth.ts` (`GET /auth/demo-users`, `POST /auth/demo-login`).

Các component và trang không phụ thuộc chế độ, chỉ dùng `Api` và `qk` (query key).

## Chạy với backend thật

Hướng dẫn đầy đủ (DB + API + Web): [`../README.md`](../README.md). Tóm tắt phía web:

1. Chạy backend (`smart-event-api`, profile `dev`, cổng 8080) theo README của nó.
2. Tạo `.env.local` từ `.env.example`:

   | Biến                | Giá trị                                   | Ý nghĩa                              |
   | ------------------- | ----------------------------------------- | ------------------------------------ |
   | `VITE_API_MODE`     | `mock` (mặc định) \| `http`               | Nguồn dữ liệu của giao diện          |
   | `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` (mặc định) | Địa chỉ API khi `VITE_API_MODE=http` |

3. `npm run dev` (hoặc `npm run build && npm run preview`; biến `VITE_*` được đóng vào lúc build, đổi biến thì build lại).

Khác biệt ở chế độ http:

- Đăng nhập lấy token JWT từ backend; token hết hạn (401) → tự đăng xuất, về `/login` kèm thông báo
  "Phiên đăng nhập đã hết hạn".
- Không có kênh đẩy thay đổi: các query IoT (và gợi ý nhân sự AI) **tự làm mới mỗi 3 giây**; mỗi mutation thành công
  làm mới toàn bộ query. Bộ mô phỏng IoT vẫn chạy trong trình duyệt và gửi số đo lên `POST /readings`.
- "Đặt lại dữ liệu demo" gọi `POST /system/reset`, nên chỉ hiện với Quản trị hệ thống và Ban tổ chức.
- Backend tắt → các trang hiện "Không kết nối được máy chủ" kèm nút **Thử lại**.

**Contract test** — cùng một bộ kịch bản (đặt lại dữ liệu, mua vé với `TECH20`, check-in `VTS-DEMO-01` hai lần,
vendor chỉ thấy hợp đồng của mình, trợ lý AI trả lời doanh thu) chạy trên mock và, khi có `CONTRACT_API_URL`, trên
API thật:

Git Bash / macOS / Linux:

```bash
CONTRACT_API_URL=http://localhost:8080/api/v1 npx vitest run src/api/contract
```

PowerShell:

```powershell
$env:CONTRACT_API_URL = 'http://localhost:8080/api/v1'
npx vitest run src/api/contract
Remove-Item Env:CONTRACT_API_URL
```

Không đặt biến thì phần http được bỏ qua (`npm run test` chỉ chạy mock).

**Luồng demo trên backend thật:**

```bash
npm run screenshots -- --api http                     # ảnh lưu vào thư mục tạm (in ở cuối log)
npm run screenshots -- --api http --out <thư mục>     # chọn thư mục ảnh
```

Script tự `docker compose up -d --wait` trong `../smart-event-api`; nếu `http://localhost:8080/actuator/health`
chưa `UP` thì tự chạy `mvnw spring-boot:run` (profile `dev`, cờ NIO trên Windows; JDK chọn theo
`SMARTEVENT_JAVA_HOME` → `JAVA_HOME` nếu là 21+ → `C:\Program Files\Java\*` / `C:\Program Files\Eclipse Adoptium\*` →
`java` trên `PATH`, xem [README chung](../README.md#yêu-cầu)), chờ tối đa 120 giây, log ở
`<thư mục tạm>/smartevent-demo-backend.log`. Sau đó build web với `VITE_API_MODE=http`, đăng nhập Ban tổ chức gọi
`POST /system/reset`, chạy 6 bước với cùng các kiểm tra như bản mock (IoT chờ "Quá tải" tối đa 60 giây), và báo lỗi
nếu trang có lỗi JavaScript hoặc `console.error`. Cuối cùng (kể cả khi bấm Ctrl+C) chỉ tắt backend nếu chính script
đã bật nó. `--no-build` chỉ chạy khi `dist/` do script build cho đúng chế độ đó (ghi trong `dist/.api-mode`). Mặc định ảnh
**không** ghi đè bộ ảnh ở `tools/screenshots` (bộ ảnh của bản mock).
