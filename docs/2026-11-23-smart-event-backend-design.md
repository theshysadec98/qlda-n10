# Thiết kế: Backend Java cho SmartEvent

Ngày: 2026-11-23 · Trạng thái: chờ duyệt · Bổ sung cho `docs/2026-11-23-smart-event-design.md`

## 1. Mục đích và lý do

Prototype hiện tại là SPA React chạy trên lớp API giả (`src/api/mock`). Người dùng muốn **backend Java thật** để:
- frontend gọi API thật;
- hồ sơ (báo cáo, slide, Excel) phản ánh đúng việc đã code backend.

Code backend phải tuân theo các rule Java của người dùng (`~/.claude/rules/backend-*.md`, skill `backend-best-practices`) và được format bằng **Spotless**.

## 2. Quyết định đã chốt với người dùng (23/11/2026)

| Vấn đề | Lựa chọn |
|---|---|
| Kiến trúc | **Spring Boot monolith REST**: một service, một DB, tổ chức theo module. Người dùng chọn phương án này dù rule mặc định của họ là gateway + gRPC. Vì vậy rule gRPC/protobuf không áp dụng cho dự án này. |
| JDK | Người dùng **tự cài JDK 21**. Dùng Spring Boot 3.x, Java 21 LTS. |
| Phạm vi | Frontend gọi API thật (vẫn giữ mock để demo offline) **và** cập nhật cả 4 hồ sơ. |

## 3. Mục tiêu / Không làm / Thất bại nếu

**Mục tiêu**
- `2.San_pham/smart-event-api/` chạy được bằng `docker compose up -d` (PostgreSQL) + `mvn spring-boot:run`, có Swagger UI.
- Có REST API tương ứng **1–1 với interface `Api`** của frontend (17 nhóm: events, milestones, tasks, program, attendees, tickets, orders, checkins, staff, vendors, sponsors, budget, feedback, iot, users, audit, ai). Nhờ đó FE chỉ cần thêm `src/api/http/` để chuyển sang API thật.
- Luồng demo 6 bước (spec §5.3) chạy được trên backend thật. Script Playwright có thêm chế độ `--api http`.
- `mvn verify` xanh: unit test, integration test (Testcontainers PostgreSQL) và `spotless:check`.

**Không làm**
- Không làm microservice và không dùng gRPC (theo lựa chọn của người dùng).
- Không có đăng nhập bằng mật khẩu. Chỉ có đăng nhập demo theo role và cấp JWT, giữ đúng trải nghiệm hiện tại.
- Không kết nối thiết bị IoT/NFC thật, không gọi LLM thật, không có cổng thanh toán thật. Các phần này vẫn là mô phỏng.
- Không deploy lên cloud.

**Thất bại nếu**
- Code vi phạm rule: query trong vòng lặp, không projection, chuỗi ma thuật, tự tính ngày tháng thủ công, `@Lazy` để giấu vòng phụ thuộc, test thiếu comment `Given / When / Then`, dùng `antMatchers`/`permitAll` rộng.
- FE ở chế độ http hiển thị khác so với chế độ mock (số liệu, thông báo lỗi, quyền).
- Hồ sơ vẫn nói "backend theo kế hoạch" trong khi backend đã có, hoặc ngược lại nói quá những gì đã làm.

## 4. Các hướng đã cân nhắc

| Hướng | Đánh đổi | Kết quả |
|---|---|---|
| Gateway REST + 1 domain service qua gRPC | Đúng rule; nhưng thêm protobuf và 2 service | Người dùng không chọn |
| Gateway + nhiều domain service gRPC | Khớp sơ đồ cũ; khối lượng gấp nhiều lần | Không chọn |
| **Spring Boot monolith REST, chia module** | Đơn giản, kịp hạn 10/12; phải sửa lại sơ đồ kiến trúc trong hồ sơ | **Chọn** |

## 5. Thiết kế (quyết định của Claude, người dùng có thể sửa)

### 5.1 Stack
- Java 21, Spring Boot 3.4.x (web, validation, data-jpa, security, actuator), PostgreSQL 16 (Docker Compose), Flyway, springdoc-openapi.
- JWT: ký bằng `spring-security-oauth2-resource-server` + `nimbus-jose-jwt` với khoá HMAC lấy từ cấu hình. Không tự viết code xử lý JWT.
- Test: JUnit 5, Mockito, AssertJ (chỉ dùng khi thật sự cần), Testcontainers (PostgreSQL), Spring Boot Test.
- Format: **Spotless** với `palantirJavaFormat`, `removeUnusedImports`, `importOrder`. `spotless:check` gắn vào phase `verify`.
- Không dùng Lombok (tránh phụ thuộc annotation processor, code tường minh). Dùng `record` cho DTO.

### 5.2 Cấu trúc (package theo module)
```
2.San_pham/smart-event-api/
  pom.xml · docker-compose.yml · README.md
  src/main/java/vn/nhom10/smartevent/
    SmartEventApplication.java
    common/      # constants, DateRanges (tiện ích ngày), error (ProblemDetail + ApiException), audit, security (JWT, Role, Permissions)
    event/ program/ attendee/ ticketing/ checkin/ staff/ vendor/ sponsor/ budget/ feedback/ iot/ analytics/ admin/ system/
      └ mỗi module: XxxController (REST, chỉ map + auth) → XxxService (nghiệp vụ, @Transactional) → XxxRepository (Spring Data, projection) + entity + dto (record)
  src/main/resources/db/migration/V1__schema.sql …
  src/main/resources/seed/seed.json   # xuất từ seed của FE
```
Quy tắc:
- Controller không chứa nghiệp vụ.
- Service không gọi Repository của module khác. Khi cần dữ liệu module khác thì gọi qua Service public của module đó (một chiều, không vòng). Nghiệp vụ dùng chung thì tách component riêng.
- Inject qua constructor.
- JavaDoc cho class và method public.

### 5.3 Hợp đồng API
- Prefix `/api/v1`. Tên tài nguyên dạng số nhiều, kebab-case. JSON dùng camelCase giống hệt kiểu `@/domain` của FE, ngày giờ là ISO-8601 có offset, tiền là số nguyên VND.
- Mỗi method của `Api` tương ứng một endpoint, ví dụ `GET /events/{id}/attendees?segment=`, `POST /orders/purchase`, `POST /checkins`, `PATCH /vendor-deliveries/{id}/status`. Bảng ánh xạ đầy đủ nằm trong plan.
- Kiểm tra quyền check-in giữ ngữ nghĩa cũ: vé không hợp lệ trả **200** với `{ok:false, reason}` (giống mock); chỉ lỗi đầu vào mới trả 400.
- Lỗi: `ProblemDetail` (RFC 9457), `detail` là thông báo tiếng Việt giống mock (`Hết vé`, `Mã giảm giá không hợp lệ`, `Chưa mở bán`, `Đã đóng bán`, `Không tìm thấy …`). 400 cho lỗi validate, 403 cho thiếu quyền, 404, 409 cho xung đột nghiệp vụ.

### 5.4 Bảo mật
- `POST /api/v1/auth/demo-login {userId}` trả JWT (claim `sub`, `role` và các id liên kết như vendorId…).
- `SecurityFilterChain` dùng `authorizeHttpRequests` + `requestMatchers`; chỉ `/api/v1/auth/**`, `/actuator/health` và `/swagger-ui/**`, `/v3/api-docs/**` (chỉ ở profile dev) là public.
- Phân quyền dùng một ma trận `Permissions` sao y `src/lib/permissions.ts`, có test so khớp hai bên. Áp quyền ở mức method bằng `@PreAuthorize`.
- Dữ liệu được lọc theo người dùng phía server. Ví dụ vendor chỉ thấy dữ liệu có vendorId của mình, kể cả khi client cố truyền vendorId khác.
- CORS cho origin của Vite dev/preview, cấu hình theo profile.
- Không dùng `antMatchers`, không bật AJP, không `enableDefaultTyping`.

### 5.5 Dữ liệu
- Flyway tạo 29 bảng tương ứng 29 collection của `Db`. Có FK, index cho các cột lọc (`event_id`, `vendor_id`…) và unique cho `ticket.code` và `discount_code(event_id, code)`.
- **Seed**: chỉ có một nguồn duy nhất là `buildSeed` của FE. Script `npm run export-seed` xuất `seed.json` cùng mốc ngày `anchorDate`. `DemoDataLoader` (profile `dev`/`demo`) nạp seed khi DB rỗng hoặc khi gọi `POST /api/v1/system/reset`, và **dời mọi mốc thời gian** theo khoảng chênh (hôm nay − anchorDate). Cách này giữ đúng hành vi "dữ liệu demo theo ngày" đã có ở FE. Mỗi ngày mới seed tự nạp lại khi khởi động hoặc qua job `@Scheduled` lúc 00:05.
- Mọi tính toán ngày tháng đi qua `DateRanges` (đầu ngày, đầu ngày kế tiếp theo `Asia/Ho_Chi_Minh`, so sánh bằng `$lt`-style `<`), có JUnit kiểm tra timezone.

### 5.6 Nghiệp vụ và mô phỏng
- Port các rule thuần của FE sang Java có test tương đương: `validateCheckIn`, `budgetSummary`, `findSessionConflicts`, `computeNps`, `zoneLoad`, quy tắc giảm giá và cửa sổ bán vé, `nextDeliveryStatus`.
- AI (rule-based) port sang module `analytics`: forecast, recommend, staffing, summarize, chat. Ghi rõ là mô phỏng.
- IoT: bộ mô phỏng vẫn chạy phía FE (`useIotSimulatorRunner`), FE gọi `POST /iot/readings` để đẩy dữ liệu. Backend lưu và giới hạn 60 bản ghi mỗi thiết bị. Ở chế độ http, FE lấy cập nhật realtime bằng polling 3 giây cho nhóm query `iot`. Không cần WebSocket.
- NFC: vẫn mô phỏng phía FE, backend chỉ nhận `method: 'nfc'`.

### 5.7 Frontend
- Thêm `src/api/http/` implement `Api` bằng `fetch`. Có interceptor gắn JWT, chuyển `ProblemDetail` thành `Error(detail)`.
- Chọn chế độ qua biến `VITE_API_MODE=mock|http` (mặc định `mock`, để demo offline vẫn chạy).
- Đăng nhập ở chế độ http gọi `demo-login`. Nút "Đặt lại dữ liệu demo" gọi `/system/reset`.
- Bộ test hiện có vẫn chạy trên mock. Thêm một bộ contract test chạy cùng một tập kịch bản trên cả `mock` và `http` (dùng MSW hoặc chạy backend thật trong CI cục bộ). Kịch bản chi tiết chốt trong plan.

### 5.8 Hồ sơ cần cập nhật
- Báo cáo:
  - Kiến trúc chuyển sang modular monolith: vẽ lại `architecture.svg` và `deployment.svg`, sửa sequence check-in.
  - Mục lập trình: backend đã code, kèm danh sách API, số test và quy chuẩn code (Spotless, rule).
  - Phần kiểm thử: thêm test backend.
- WBS/xlsx: các dòng backend ở giai đoạn 6 đã làm xong chuyển "Hoàn thành"/"Đang làm" kèm mốc ngày thực tế trước 10/12. Tích hợp thiết bị thật, AI thật, UAT, triển khai vẫn là "Kế hoạch". EVM tính lại.
- Slide 8 (kiến trúc) và slide 9 (kết quả) cập nhật tương ứng.
- Task 28 (rà soát chéo toàn bộ hồ sơ) chạy **sau** phần cập nhật này.

## 6. Ràng buộc
- Hạn 10/12/2026.
- Windows, Docker có sẵn, Maven 3.9.16. JDK 21 do người dùng cài.
- Tuân theo các rule trong `~/.claude/rules/`: backend-java-standards, null-safety, spring-dependencies, cve-priority-antipatterns, unit-test-best-practices, junit-exception-assertions. Rule gRPC không áp dụng (xem §2).

## 7. Để builder tự quyết
- Phiên bản patch cụ thể của các thư viện (dùng bản ổn định mới nhất, đã phát hành ≥ 2 tuần).
- Tên endpoint chi tiết, miễn ánh xạ 1–1 với `Api` và được ghi trong README.
- Thứ tự dựng các module.
