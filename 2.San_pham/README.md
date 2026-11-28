# SmartEvent – Sản phẩm

Thư mục này chứa mã nguồn **SmartEvent – Hệ thống Quản lý Sự kiện Thông minh** (khách hàng giả định: Công ty CP Tổ
chức Sự kiện Ánh Dương; sự kiện demo chính: **Vietnam Tech Summit 2026**).

| Dự án                                  | Nội dung                                                                                                                                             | Tài liệu                            |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| [`smart-event-web/`](smart-event-web/) | Giao diện web React 19 + TypeScript (Vite). Chạy được **một mình** ở chế độ `mock` (dữ liệu mẫu trong trình duyệt) hoặc nối backend ở chế độ `http`. | [README](smart-event-web/README.md) |
| [`smart-event-api/`](smart-event-api/) | Backend REST Spring Boot 3.4 (Java 21) + PostgreSQL 16 (Docker), JWT, Flyway. Hợp đồng API 1–1 với lớp `api/` của web.                               | [README](smart-event-api/README.md) |

Hai chế độ dùng **cùng một bộ dữ liệu mẫu** (seed của web được xuất sang backend), nên kịch bản demo, tài khoản, mã
vé và mã giảm giá giống hệt nhau.

## Yêu cầu

- **Node.js ≥ 20** và npm (cho web).
- **JDK 21** (cho backend; không cần cài Maven, dự án có Maven Wrapper). Nếu `java -version` trên máy ra bản cũ hơn
  (ví dụ 1.8), đặt `JAVA_HOME` trỏ tới JDK 21 (đường dẫn dưới đây là ví dụ, thay bằng thư mục JDK 21 trên máy bạn):
  - PowerShell (chỉ cửa sổ hiện tại): `$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21.0.12'`
  - Git Bash: `export JAVA_HOME="/c/Program Files/Java/jdk-21.0.12"`
  - Cố định cho tài khoản Windows: `setx JAVA_HOME "C:\Program Files\Java\jdk-21.0.12"` rồi **mở terminal mới**.
  - Kiểm tra: `& "$env:JAVA_HOME\bin\java" -version` (PowerShell) → `version "21..."`.
  - Riêng script demo (`npm run screenshots -- --api http`) chọn JDK theo thứ tự: biến **`SMARTEVENT_JAVA_HOME`**
    (đặt khi muốn chỉ định JDK cho script mà không đổi `JAVA_HOME` chung), `JAVA_HOME` nếu là JDK 21+, JDK 21+ trong
    `C:\Program Files\Java\*` hoặc `C:\Program Files\Eclipse Adoptium\*`, cuối cùng là `java` trên `PATH` nếu là 21+.
- **Docker Desktop** đang chạy (PostgreSQL cho backend và integration test).

## Cách 1 — Chỉ giao diện (chế độ mock)

Không cần Java hay Docker. Dữ liệu nằm trong localStorage của trình duyệt.

```bash
cd smart-event-web
npm install
npm run dev            # http://localhost:5173
```

## Cách 2 — Full-stack (DB + API + Web)

Mở 2 terminal.

**Terminal 1 — Database + API**

PowerShell:

```powershell
cd smart-event-api
docker compose up -d --wait                       # PostgreSQL 16 ở localhost:5433
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21.0.12'
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev" "-Dspring-boot.run.jvmArguments=-Djdk.net.unixdomain.tmpdir=C:\Windows\Temp"
```

Git Bash (Windows):

```bash
cd smart-event-api
docker compose up -d --wait
export JAVA_HOME="/c/Program Files/Java/jdk-21.0.12"
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev \
  '-Dspring-boot.run.jvmArguments=-Djdk.net.unixdomain.tmpdir=C:\Windows\Temp'
```

macOS/Linux: như Git Bash nhưng **bỏ** dòng `jvmArguments` (cờ NIO chỉ dành cho Windows, xem Xử lý sự cố).

Chờ log `Started SmartEventApplication` (10–20 giây). Kiểm tra http://localhost:8080/actuator/health →
`{"status":"UP"}`; Swagger UI: http://localhost:8080/swagger-ui.html. Lần đầu chạy Flyway tạo schema và API tự nạp
dữ liệu demo cho ngày hôm nay.

**Terminal 2 — Web ở chế độ http**

```bash
cd smart-event-web
npm install
```

Tạo file `smart-event-web/.env.local` (copy từ `.env.example`):

```
VITE_API_MODE=http
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

```bash
npm run dev            # http://localhost:5173 — trang đăng nhập ghi "dữ liệu mẫu trên máy chủ"
```

Bản build: `npm run build && npm run preview` (http://localhost:4173; biến `VITE_*` được đóng vào lúc build). Muốn
quay lại mock: xoá `.env.local` hoặc đặt `VITE_API_MODE=mock`, rồi khởi động lại `npm run dev`.

**Chạy tự động cả luồng demo trên backend thật** (Playwright, tự bật DB + API nếu chưa chạy, tự tắt API nếu do nó
bật):

```bash
cd smart-event-web
npx playwright install chromium      # lần đầu
npm run screenshots -- --api http   # ảnh lưu vào thư mục tạm, đường dẫn in ở cuối log
```

## Tài khoản và dữ liệu demo

Trang đăng nhập có 6 thẻ vai trò, bấm để vào (không cần mật khẩu).

| Vai trò           | Người dùng demo                      | userId (API)  |
| ----------------- | ------------------------------------ | ------------- |
| Quản trị hệ thống | Trần Quốc Bảo                        | `u-admin`     |
| Ban tổ chức       | Nguyễn Thu Hà                        | `u-organizer` |
| Nhân sự / TNV     | Phạm Minh Khôi                       | `u-staff`     |
| Người tham dự     | Lê Hoàng Anh                         | `u-attendee`  |
| Nhà tài trợ       | Đặng Quang Huy (TechNova Việt Nam)   | `u-sponsor`   |
| Nhà cung cấp      | Vũ Thanh Tùng (Sonic Stage Việt Nam) | `u-vendor`    |

- **Mã vé demo `VTS-DEMO-01`** (vé của Lê Hoàng Anh): Check-in → tab **Nhập mã**; lần đầu "Check-in thành công",
  lần hai "Đã check-in lúc …".
- **Mã giảm giá `TECH20`**: giảm 20% khi mua vé Vietnam Tech Summit 2026.
- NPS và AI tóm tắt có sẵn ở sự kiện đã kết thúc **Lễ hội Âm nhạc Mùa Thu 2026**.
- Dữ liệu được dời theo ngày: Vietnam Tech Summit 2026 luôn "đang diễn ra" hôm nay. Backend nạp lại seed mỗi ngày
  lúc 00:05; muốn làm lại trong ngày: menu người dùng → **"Đặt lại dữ liệu demo"** (chế độ http: chỉ Quản trị hệ
  thống / Ban tổ chức) hoặc `POST /api/v1/system/reset`.

Kịch bản demo 6 bước: xem [smart-event-web/README.md](smart-event-web/README.md#kịch-bản-demo-6-bước).

## Xử lý sự cố

| Vấn đề                                                                                         | Cách xử lý                                                                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cổng **5433** bận khi `docker compose up`                                                      | Có PostgreSQL/container khác dùng 5433: `docker ps` rồi dừng nó, hoặc đổi cổng trong `smart-event-api/docker-compose.yml` và đặt `SMARTEVENT_DB_URL=jdbc:postgresql://localhost:<cổng>/smartevent`.                                                             |
| Cổng **8080** bận (`Port 8080 was already in use`)                                             | Một API cũ còn chạy. PowerShell: `Get-NetTCPConnection -LocalPort 8080 -State Listen` → `Stop-Process -Id <OwningProcess>`. Hoặc chạy cổng khác bằng `"-Dspring-boot.run.arguments=--server.port=8081"` và sửa `VITE_API_BASE_URL`.                             |
| `FlywayValidateException` / _checksum mismatch_ sau khi pull code mới                          | DB dev được tạo từ migration cũ. Tạo lại: `cd smart-event-api && docker compose down -v && docker compose up -d --wait` (mất dữ liệu demo đã thao tác; seed tự nạp lại khi API khởi động).                                                                      |
| API không khởi động: thiếu `smartevent.jwt.secret`                                             | Chỉ profile `dev` (và `test`) có sẵn khoá JWT. Chạy profile `demo` phải đặt `SMARTEVENT_JWT_SECRET` (≥ 32 ký tự) và `SMARTEVENT_CORS_ALLOWED_ORIGINS`. Không chạy `dev` trên máy dùng chung (khoá dev là công khai).                                            |
| Windows: lỗi _Unable to establish loopback connection_ / _UnixDomainSockets_ khi khởi động API | Thường gặp khi thư mục tạm của người dùng (nơi JVM tạo socket loopback cho NIO selector) có đường dẫn dài hoặc bị chặn ghi. Giữ cờ `-Djdk.net.unixdomain.tmpdir=C:\Windows\Temp` (qua `spring-boot.run.jvmArguments`) như lệnh ở trên để dùng thư mục tạm khác. |
| `release version 21 not supported` / `UnsupportedClassVersionError`                            | Maven đang dùng JDK cũ: đặt `JAVA_HOME` như mục Yêu cầu, trong đúng terminal chạy lệnh.                                                                                                                                                                         |
| Script demo báo "không tìm thấy JDK 21+"                                                       | Đặt `SMARTEVENT_JAVA_HOME` (hoặc `JAVA_HOME`) trỏ tới thư mục JDK 21, hoặc đưa `java` 21 lên `PATH`. Log khởi động backend của script: `<thư mục tạm>/smartevent-demo-backend.log`.                                                                             |
| Script demo báo `--no-build: dist/ was built for …`                                            | `dist/` đang là bản build của chế độ khác (hoặc do `npm run build` tay). Chạy lại không có `--no-build`.                                                                                                                                                        |
| `Connection refused localhost:5433` khi API khởi động                                          | Docker Desktop chưa chạy hoặc DB chưa sẵn sàng: `cd smart-event-api && docker compose up -d --wait`.                                                                                                                                                            |
| Integration test lỗi _Could not find a valid Docker environment_                               | Bật Docker Desktop rồi chạy lại `./mvnw verify` (Testcontainers cần Docker).                                                                                                                                                                                    |
| Web báo "Không kết nối được máy chủ"                                                           | API chưa chạy hoặc sai `VITE_API_BASE_URL`; kiểm tra `/actuator/health`, sửa `.env.local` rồi khởi động lại `npm run dev` (hoặc build lại).                                                                                                                     |
| Trình duyệt báo lỗi CORS                                                                       | Mở web ở cổng 5173 / 4173 / 4317 (được phép trong profile `dev`), hoặc thêm origin vào `SMARTEVENT_CORS_ALLOWED_ORIGINS`.                                                                                                                                       |
| Bị đưa về trang đăng nhập, toast "Phiên đăng nhập đã hết hạn"                                  | Token hết hạn (12 giờ) hoặc API khởi động lại với khoá khác: đăng nhập lại.                                                                                                                                                                                     |
