# smart-event-api

Backend của **SmartEvent – Hệ thống Quản lý Sự kiện Thông minh**: REST API Spring Boot 3.4 (Java 21), PostgreSQL 16,
Flyway, JWT. Hợp đồng API tương ứng 1–1 với interface `Api` của frontend (`../smart-event-web/src/api/types.ts`):
cùng tên trường JSON, cùng giá trị enum, cùng thông báo lỗi tiếng Việt. Frontend chạy chế độ `http` sẽ gọi API này.

Hướng dẫn chạy cả hệ thống (DB + API + Web): xem [`../README.md`](../README.md).

## Yêu cầu

- **JDK 21.** Dự án dùng Maven Wrapper (`mvnw` / `mvnw.cmd`), không cần cài Maven. Nếu `java` trên `PATH` là bản
  cũ hơn (ví dụ Java 8), đặt `JAVA_HOME` trỏ tới JDK 21 **trong cửa sổ terminal đang dùng** trước khi chạy Maven:
  - PowerShell: `$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21.0.12'`
  - Git Bash: `export JAVA_HOME="/c/Program Files/Java/jdk-21.0.12"`
  - Đặt cố định cho tài khoản Windows: `setx JAVA_HOME "C:\Program Files\Java\jdk-21.0.12"` rồi mở terminal mới
    (hoặc System Properties → Environment Variables). Kiểm tra: `& "$env:JAVA_HOME\bin\java" -version` → `21.x`.
- **Docker Desktop** (đang chạy): PostgreSQL cho môi trường dev và Testcontainers cho integration test.

## Chạy

PostgreSQL chạy bằng Docker ở cổng **5433** (tránh đụng PostgreSQL cài sẵn), API ở cổng **8080**.

PowerShell (Windows):

```powershell
docker compose up -d --wait
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21.0.12'
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev" "-Dspring-boot.run.jvmArguments=-Djdk.net.unixdomain.tmpdir=C:\Windows\Temp"
```

Git Bash / macOS / Linux:

```bash
docker compose up -d --wait
export JAVA_HOME="/c/Program Files/Java/jdk-21.0.12"   # chỉ cần khi java mặc định không phải 21
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev \
  '-Dspring-boot.run.jvmArguments=-Djdk.net.unixdomain.tmpdir=C:\Windows\Temp'   # dòng này chỉ cần trên Windows
```

Khởi động xong (khoảng 10–20 giây) kiểm tra:

- Health: http://localhost:8080/actuator/health → `{"status":"UP"}`
- Swagger UI (chỉ profile `dev`): http://localhost:8080/swagger-ui.html — bấm **Authorize**, dán token lấy từ
  `POST /api/v1/auth/demo-login`.

Lần chạy đầu Flyway tạo schema, sau đó ứng dụng nạp dữ liệu demo. Dừng API bằng `Ctrl+C`; dừng DB bằng
`docker compose down` (giữ dữ liệu) hoặc `docker compose down -v` (xoá cả volume).

> **Cờ NIO trên Windows.** Lỗi _Unable to establish loopback connection_ khi khởi động thường gặp khi thư mục tạm
> của người dùng (nơi JVM tạo socket loopback cho NIO selector) có đường dẫn dài hoặc bị chặn ghi.
> `-Djdk.net.unixdomain.tmpdir=C:\Windows\Temp` chỉ định thư mục tạm khác cho socket đó. Trên macOS/Linux bỏ cờ này.
> Chi tiết: [Xử lý sự cố](../README.md#xử-lý-sự-cố).

## Profile

| Profile | Dùng khi            | Đặc điểm                                                                                                                                                                                                                                            |
| ------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dev`   | Máy lập trình viên  | Khoá JWT dev có sẵn trong `application-dev.yml` (**công khai, chỉ dùng cục bộ**), Swagger UI bật, CORS cho `localhost:5173/4173/4317`, nạp seed khi khởi động + nạp lại lúc 00:05 mỗi ngày.                                                         |
| `demo`  | Máy demo dùng chung | Như `dev` về seed nhưng **không** có khoá JWT và Swagger: bắt buộc đặt `SMARTEVENT_JWT_SECRET` (≥ 32 byte), nếu không ứng dụng từ chối khởi động; đặt `SMARTEVENT_CORS_ALLOWED_ORIGINS` cho origin của web (để trống thì trình duyệt bị chặn CORS). |
| `test`  | Integration test    | Datasource lấy từ Testcontainers, khoá JWT test, không nạp seed tự động (test tự nạp/đặt lại).                                                                                                                                                      |

Biến môi trường khác: `SMARTEVENT_DB_URL` (mặc định `jdbc:postgresql://localhost:5433/smartevent`),
`SMARTEVENT_DB_USER`, `SMARTEVENT_DB_PASSWORD` (mặc định `smartevent`, chỉ cho dev).

Ví dụ chạy profile `demo` (PowerShell):

```powershell
$env:SMARTEVENT_JWT_SECRET = '<chuỗi ngẫu nhiên tối thiểu 32 ký tự>'
$env:SMARTEVENT_CORS_ALLOWED_ORIGINS = 'http://localhost:4173'
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"
```

**Không bao giờ chạy profile `dev` trên máy dùng chung hoặc truy cập được từ mạng**: khoá JWT của nó đã commit nên
ai cũng tạo được token cho mọi vai trò, và Swagger mở không cần token.

## Kiến trúc

**Modular monolith REST**: một ứng dụng Spring Boot, chia package theo phân hệ nghiệp vụ (tương ứng các nhóm trong
`Api` của frontend). Mỗi phân hệ có ba lớp:

- **Controller**: chỉ ánh xạ request/response, kiểm tra quyền bằng `@PreAuthorize` (biểu thức trong `Policies`) và
  lấy người gọi qua `CurrentUser`. Không chứa nghiệp vụ.
- **Service**: nghiệp vụ, `@Transactional(readOnly = true)` ở mức class, phương thức ghi `@Transactional`; kiểm tra
  dữ liệu trước khi lưu; ghi nhật ký `AuditService.record(...)` với nhãn tiếng Việt giống bản mock.
- **Repository** (Spring Data JPA): trả **projection** (`XxxRow extends XxxFields`) thay vì entity đầy đủ; lọc tuỳ chọn
  bằng `(:p is null or col = :p)` trong SQL; sắp xếp xác định; có hàm tìm theo lô để tránh truy vấn trong vòng lặp.

Rule nghiệp vụ thuần (giá vé + mã giảm giá, cửa sổ bán vé, kiểm tra check-in, trùng lịch phiên, NPS, tải khu vực
IoT, luồng giao hàng, tổng hợp ngân sách, AI mô phỏng) nằm trong `*/rule/`, port từ `src/lib/domain` của frontend với
cùng bộ số liệu test.

```
src/main/java/vn/nhom10/smartevent/
├─ SmartEventApplication.java
├─ common/
│  ├─ Constants.java        # đường dẫn API, thông báo lỗi tiếng Việt, nhãn validate, tên cột… (không chuỗi ma thuật)
│  ├─ error/                # ApiException, ErrorCode, GlobalExceptionHandler → ProblemDetail (RFC 9457)
│  ├─ security/             # SecurityConfig, JwtService, Role, ModuleKey, Permissions (sao y FE), Policies, Scope, CurrentUser
│  ├─ persistence/          # CodedEnum + CodeEnumConverter (enum ↔ chuỗi chữ thường), entity id gán sẵn
│  ├─ time/DateRanges.java  # mọi phép tính ngày/khoảng thời gian (zone Asia/Ho_Chi_Minh, nửa mở [start, end))
│  ├─ text/, id/, web/      # định dạng, slug, sinh id, binding enum trong query param
├─ admin/       # đăng nhập demo, người dùng, nhật ký (audit log)
├─ event/       # sự kiện, mốc, công việc (Kanban)
├─ program/     # phiên, phòng, diễn giả
├─ attendee/    # người tham dự, lịch cá nhân, import
├─ ticketing/   # loại vé, mã giảm giá, đơn hàng, vé
├─ checkin/     # check-in (QR / mã / NFC)
├─ staff/       # nhân sự, ca làm, sự cố
├─ vendor/      # nhà cung cấp, hợp đồng, giao hàng
├─ sponsor/     # nhà tài trợ, gói tài trợ, quyền lợi, lượt ghé gian hàng
├─ budget/      # hạng mục ngân sách, khoản thu
├─ feedback/    # đánh giá, NPS
├─ iot/         # khu vực, thiết bị, số đo cảm biến
├─ analytics/   # AI mô phỏng: dự báo, gợi ý phiên, phân bổ nhân sự, tóm tắt phản hồi, trợ lý
└─ system/      # nạp seed, dời ngày, nạp lại hằng ngày, POST /system/reset
```

## Endpoint

Tiền tố `/api/v1`. Đầy đủ tham số và schema: Swagger UI. Quyền theo ma trận vai trò × phân hệ (giống
`src/lib/permissions.ts` của frontend; `PermissionsParityTest` báo lỗi nếu hai bên lệch).

| Nhóm               | Endpoint                                                                                                                                                                                                                                                    | Quyền chính                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| auth               | `GET /auth/demo-users` → `[{id, name, role, avatarUrl?}]` · `POST /auth/demo-login {userId}` → `{token, user}`                                                                                                                                              | công khai                                                             |
| system             | `POST /system/reset` (204)                                                                                                                                                                                                                                  | admin, organizer                                                      |
| events             | `GET /events?status=` · `GET /events/{id}` · `POST /events`                                                                                                                                                                                                 | đã đăng nhập · tạo: organizer                                         |
| milestones / tasks | `GET /milestones?eventId=` · `GET /milestones/{id}` · `GET /tasks?eventId=&assigneeStaffId=&status=` · `GET /tasks/{id}` · `PATCH /tasks/{id}/status {status}`                                                                                              | events:view · đổi trạng thái: events:manage                           |
| program            | `GET /sessions?eventId=&roomId=` · `GET /sessions/{id}` · `GET /rooms?eventId=` · `GET /speakers` · `PUT /sessions`                                                                                                                                         | program:view · ghi: program:manage                                    |
| attendees          | `GET /attendees?eventId=&segment=` · `GET /attendees/{id}` · `POST /attendees/{id}/schedule/{sessionId}/toggle` · `POST /events/{eventId}/attendees/import` (body: mảng JSON)                                                                               | attendees:view / check-in / admin; attendee chỉ xem/sửa lịch của mình |
| tickets            | `GET /tickets?eventId=&attendeeId=&status=` · `GET /tickets/{id}` · `GET /ticket-types?eventId=` · `GET /discount-codes?eventId=`                                                                                                                           | tickets:view, check-in, admin                                         |
| orders             | `GET /orders?eventId=&attendeeId=` · `GET /orders/{id}` · `POST /orders/purchase` → `{order, tickets}`                                                                                                                                                      | mua: tickets:manage hoặc attendee                                     |
| checkins           | `GET /checkins?eventId=&staffId=` · `GET /checkins/{id}` · `POST /checkins` → `{ok, reason?, ticket?}`                                                                                                                                                      | checkin:manage (staff, organizer)                                     |
| staff              | `GET /staff?eventId=` · `GET /staff/{id}` · `GET /shifts?staffId=&zoneId=` · `POST /shifts` · `POST /incidents`                                                                                                                                             | staff:view · phân ca: staff:manage                                    |
| vendors            | `GET /vendors?vendorId=` · `GET /vendors/{id}` · `GET /vendor-contracts?eventId=&vendorId=` · `GET /vendor-contracts/{id}` · `GET /vendor-deliveries?eventId=&vendorId=&contractId=` · `PATCH /vendor-deliveries/{id}/status`                               | vendors:view; vendor chỉ thấy dữ liệu của mình                        |
| sponsors           | `GET /sponsors?sponsorId=` · `GET /sponsors/{id}` · `GET /sponsorships?eventId=&sponsorId=` · `GET /sponsor-benefits?sponsorshipId=&sponsorId=` · `GET /booth-visits?sponsorId=` · `PATCH /sponsorships/{id}/stage` · `PATCH /sponsor-benefits/{id} {done}` | sponsors:view; ghi: sponsors:manage                                   |
| budget             | `GET /budget-items?eventId=` · `GET /budget-items/{id}` · `GET /incomes?eventId=` · `PUT /budget-items`                                                                                                                                                     | budget:view · ghi: budget:manage                                      |
| feedback           | `GET /feedback?eventId=&attendeeId=` · `GET /feedback/{id}` · `POST /feedback`                                                                                                                                                                              | xem: feedback:view / admin · gửi: attendee                            |
| iot                | `GET /devices?eventId=&zoneId=` · `GET /devices/{id}` · `GET /zones?eventId=` · `GET /readings?eventId=&zoneId=` (`eventId` bắt buộc) · `POST /readings` (204)                                                                                              | iot:view                                                              |
| ai                 | `GET /ai/forecast?eventId=` · `GET /ai/recommendations?limit=` · `GET /ai/staffing?eventId=` · `GET /ai/feedback-summary?eventId=` · `POST /ai/chat {eventId, question}` → `{answer}`                                                                       | analytics:view trừ sponsor · gợi ý phiên: attendee (của chính mình)   |
| users / audit      | `GET /users?role=` · `GET /users/{id}` · `GET /audit-logs?userId=&limit=` · `GET /audit-logs/{id}`                                                                                                                                                          | admin                                                                 |

Ngoài `/api/v1`: `GET /actuator/health` (công khai), `/swagger-ui.html` + `/v3/api-docs` (chỉ `dev`).

Quy ước JSON: camelCase, id là chuỗi, enum là chuỗi chữ thường như frontend (`"valid"`, `"in_transit"`), ngày giờ
ISO-8601 có offset, tiền là số nguyên VND. `actorId` không gửi trong body: server lấy từ JWT. Check-in vé không hợp
lệ **không phải lỗi**: trả 200 `{ok: false, reason}`.

Lỗi trả về `ProblemDetail` với `detail` là thông báo tiếng Việt (trùng bản mock): 400 dữ liệu không hợp lệ (kèm
`errors: {field: message}`), 401 chưa xác thực, 403 không có quyền, 404 `Không tìm thấy <đối tượng>`, 409 xung
đột nghiệp vụ (`Hết vé`, `Mã giảm giá không hợp lệ`, `Chưa mở bán`, `Đã đóng bán`, trùng khoá).

## Bảo mật

- **Đăng nhập demo**: `POST /api/v1/auth/demo-login {"userId": "u-organizer"}` trả `{token, user}`, không cần mật
  khẩu (đây là bản demo). Endpoint này **không có mật khẩu ở mọi profile** (kể cả demo), nên API chỉ được cho người đáng tin
  truy cập; profile demo không phải là "an toàn" để mở ra công khai. Mọi endpoint khác (trừ danh sách ở trên) cần header `Authorization: Bearer <token>`.
- **JWT** HS256, hạn 12 giờ (`smartevent.jwt.ttl`), khoá `smartevent.jwt.secret` ≥ 32 byte. Token chứa `sub`, `role`
  và id hồ sơ gắn với tài khoản (`vendorId`, `sponsorId`, `staffId`, `attendeeId`). Token sai thuật toán (HS512,
  `alg: none`), sai chữ ký, hết hạn hoặc thiếu claim → **401**.
- **Vai trò**: admin, organizer, staff, attendee, sponsor, vendor. Quyền kiểm tra bằng `@PreAuthorize` theo ma trận
  `Permissions` (vai trò × 14 phân hệ × view/manage). Thiếu quyền → **403**.
- **Phạm vi dữ liệu (scoping)**: với vendor, sponsor, attendee, staff, tham số `vendorId` / `sponsorId` /
  `attendeeId` / `staffId` trong request bị **ghi đè** bằng id trong token (`Scope`): vendor hỏi hợp đồng của vendor
  khác vẫn chỉ nhận dữ liệu của mình; đọc theo id bản ghi của người khác → 404.
  Quy tắc 403 so với 404: id của người dùng khác nằm trong URL/body (ví dụ `/attendees/{id}/schedule/...`) → **403** trước
  khi tra cứu; bản ghi của người khác được lấy theo id → **404**. Tài khoản chưa liên kết hồ sơ không
  đăng nhập được (403 "Tài khoản chưa được liên kết hồ sơ").
- Spring Security chỉ dùng `authorizeHttpRequests` + `requestMatchers` hẹp; không AJP, không Jackson default typing.
- CORS: `smartevent.cors.allowed-origins` (dev: 5173/4173/4317) hoặc `SMARTEVENT_CORS_ALLOWED_ORIGINS`.

## Dữ liệu

- **Flyway** (`src/main/resources/db/migration`, `V0`–`V6`), Hibernate chỉ `validate` schema. Đổi schema = thêm file
  `V<n>__*.sql` mới, không sửa file đã phát hành.
- **Seed dùng chung với frontend**: `src/main/resources/seed/seed.json` được sinh từ chính bộ sinh dữ liệu của frontend
  (`cd ../smart-event-web && npm run export-seed`), nên hai chế độ mock/http có cùng dữ liệu (cùng người dùng, vé
  `VTS-DEMO-01`, mã `TECH20`…). File lưu kèm `anchorDate`; khi nạp, `SeedShifter` dời mọi trường ngày giờ theo số ngày
  giữa `anchorDate` và hôm nay, để Vietnam Tech Summit 2026 luôn "đang diễn ra" hôm nay.
- **Nạp lại hằng ngày** (profile `dev`/`demo`): lúc khởi động nạp seed nếu dữ liệu chưa thuộc ngày hôm nay; job lúc
  00:05 (giờ Việt Nam) nạp lại cho ngày mới. Thao tác demo của ngày trước không được giữ.
- **Đặt lại thủ công**: `POST /api/v1/system/reset` (admin/organizer), hoặc trên web: menu người dùng →
  "Đặt lại dữ liệu demo" (chế độ http chỉ hiện với Quản trị hệ thống / Ban tổ chức).

Tài khoản demo (id dùng cho `demo-login`):

| userId        | Vai trò   | Tên            | Hồ sơ gắn                     |
| ------------- | --------- | -------------- | ----------------------------- |
| `u-admin`     | admin     | Trần Quốc Bảo  |                               |
| `u-organizer` | organizer | Nguyễn Thu Hà  |                               |
| `u-staff`     | staff     | Phạm Minh Khôi | `st-e1-01`                    |
| `u-attendee`  | attendee  | Lê Hoàng Anh   | `att-demo` (vé `VTS-DEMO-01`) |
| `u-sponsor`   | sponsor   | Đặng Quang Huy | `spn-01`                      |
| `u-vendor`    | vendor    | Vũ Thanh Tùng  | `v-01`                        |

Ví dụ nhanh (bash):

```bash
TOKEN=$(curl -s -X POST localhost:8080/api/v1/auth/demo-login -H 'Content-Type: application/json' \
  -d '{"userId":"u-organizer"}' | sed -E 's/.*"token":"([^"]+)".*/\1/')
curl -s "localhost:8080/api/v1/events" -H "Authorization: Bearer $TOKEN"
```

## Quy chuẩn code

- **Định dạng**: Spotless (palantir-java-format, bỏ import thừa, thứ tự import, cắt khoảng trắng cuối dòng).
  `spotless:check` chạy trong `verify`, nên luôn chạy trước khi commit:

  ```bash
  ./mvnw spotless:apply        # PowerShell: .\mvnw.cmd spotless:apply
  ```

- **Hằng số**: không viết chuỗi ma thuật (tên cột, trạng thái, thông báo) trong logic; dùng `Constants` hoặc enum
  của phân hệ. Thông báo lỗi/validate tiếng Việt nằm trong `Constants.Messages` / `Constants.Validation`.
- **Ngày giờ**: mọi phép tính đầu ngày / sang ngày / chồng lấn dùng `common.time.DateRanges` (zone
  `Asia/Ho_Chi_Minh`); khoảng thời gian nửa mở `[start, end)` (lọc `< đầu ngày hôm sau`, không `<= cuối ngày`).
- **Truy vấn**: luôn dùng projection lấy đúng cột cần; không truy vấn trong vòng lặp (tìm theo lô rồi tra `Map`);
  `Collectors.toMap` phải có hàm gộp khi khoá có thể trùng; khoá `PESSIMISTIC_WRITE` cho chỗ tranh chấp (vé cuối, cùng
  một vé check-in hai cổng).
- **Null/rỗng**: kiểm tra ở biên (controller/Bean Validation, service public), phân biệt null / rỗng / trắng; trả
  `Collections.emptyList()` thay vì `new ArrayList<>()`.
- **Spring**: inject qua constructor, không vòng phụ thuộc, không dùng `@Lazy` để che vòng. Không Lombok; DTO là
  `record`. Class/method public có JavaDoc. Mỗi file tập trung một trách nhiệm (≈ ≤ 250 dòng).
- **Bảo mật**: chỉ `requestMatchers` hẹp, không `permitAll` rộng, không HttpInvoker/AJP/Jackson default typing.
- **Test**: mỗi `@Test` có ba phần chú thích `// Given / Arrange`, `// When / Act`, `// Then / Assert`; kiểm tra
  exception bằng `assertThrows`/`assertThatThrownBy` và xác nhận thông báo; service test xác nhận không lưu/không ghi
  nhật ký ở nhánh lỗi.

## Kiểm thử

```bash
./mvnw verify          # unit test (*Test) + integration test (*IT) + spotless:check
./mvnw test            # chỉ unit test (nhanh, không cần Docker)
./mvnw verify -Dit.test=CheckInApiIT   # một integration test
```

- **Unit test** (`*Test`, Surefire): rule nghiệp vụ, service với Mockito, `SeedShifter`, ma trận quyền
  (`PermissionsParityTest` đọc `../smart-event-web/src/lib/permissions.ts`).
- **Integration test** (`*IT`, Failsafe): **cần Docker đang chạy**. `PostgresIntegrationTest` khởi động
  `postgres:16-alpine` bằng Testcontainers (profile `test`); `ApiIntegrationTest` + `ApiTestClient` gọi API thật qua
  HTTP với token demo-login, kiểm tra ProblemDetail, quyền 401/403, scoping, đồng thời (vé cuối, check-in hai cổng),
  và so khớp kết quả AI với bộ "golden" xuất từ frontend.
- **Contract test phía frontend**: với API đang chạy, `CONTRACT_API_URL=http://localhost:8080/api/v1 npx vitest run
src/api/contract` (trong `../smart-event-web`) chạy cùng kịch bản trên mock và trên API thật.
- **Demo end-to-end**: `cd ../smart-event-web && npm run screenshots -- --api http --out <thư mục tạm>` tự bật DB +
  API (nếu chưa chạy), build web chế độ http và chạy luồng demo 6 bước bằng Playwright.

## Xử lý sự cố

Bảng xử lý sự cố chung cho cả DB, API và Web (JDK, cổng 5433/8080, Flyway checksum, khoá JWT, cờ NIO trên Windows,
Docker cho integration test, CORS…) nằm ở một chỗ: [`../README.md#xử-lý-sự-cố`](../README.md#xử-lý-sự-cố).
