# SmartEvent Backend (Java) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng backend Spring Boot (monolith REST, PostgreSQL) có hợp đồng API tương ứng 1–1 với interface `Api` của frontend, nối frontend vào backend thật (vẫn giữ chế độ mock), rồi cập nhật 4 hồ sơ cho đúng hiện trạng.

**Architecture:** Một ứng dụng Spring Boot chia package theo module nghiệp vụ. Mỗi module gồm Controller (chỉ ánh xạ request và kiểm tra quyền) → Service (nghiệp vụ, `@Transactional`) → Repository (Spring Data JPA, có projection). Rule nghiệp vụ thuần được port từ `src/lib/domain` của FE thành class Java có test tương đương. Seed dùng chung một nguồn với FE (`buildSeed` → `seed.json`), nạp lại theo ngày. Ở frontend, `src/api/http` implement `Api`; biến `VITE_API_MODE` chọn chế độ `mock` hoặc `http`.

**Tech Stack:** Java 21, Spring Boot 3.4.x (web, validation, data-jpa, security, oauth2-resource-server, actuator), PostgreSQL 16 (Docker), Flyway, springdoc-openapi 2.x, JUnit 5, Mockito, Testcontainers, Spotless (palantir-java-format), Maven 3.9 + Maven Wrapper.

**Spec:** `docs/2026-11-23-smart-event-backend-design.md`. Spec gốc của dự án: `docs/2026-11-23-smart-event-design.md`.

## Global Constraints

- `ROOT` = `C:\Users\hoang.ly_drjoy\Downloads\QLDAPM_Nhom_10-20261123T014612Z-1-001\QLDAPM_Nhom_10`, branch `feat/smart-event`. Backend: `ROOT\2.San_pham\smart-event-api`. Frontend: `ROOT\2.San_pham\smart-event-web`.
- JDK 21 có sẵn ở `C:\Program Files\Java\jdk-21.0.12` nhưng PATH đang trỏ tới Java 8. Mọi lệnh Maven chạy với `JAVA_HOME="C:\Program Files\Java\jdk-21.0.12"`. Dùng Maven Wrapper (`mvnw`/`mvnw.cmd`). README hướng dẫn đặt `JAVA_HOME`.
- Package gốc: `vn.nhom10.smartevent`. Cổng: API `8080`, PostgreSQL host `5433` (tránh đụng cài đặt có sẵn), DB/user/password `smartevent`/`smartevent`/`smartevent` (chỉ dùng cho dev).
- Spotless gồm `palantirJavaFormat`, `removeUnusedImports`, `importOrder()`, `trimTrailingWhitespace`, `endWithNewline`. `spotless:check` chạy ở phase `verify`. Code mới phải qua `mvnw spotless:apply` trước khi commit.
- Rule bắt buộc (đọc file trước khi code): `~/.claude/rules/backend-java-standards.md`, `backend-null-safety.md`, `backend-spring-dependencies.md`, `backend-cve-priority-antipatterns.md`, `backend-unit-test-best-practices.md`, `backend-junit-exception-assertions.md`, skill `~/.claude/skills/backend-best-practices/SKILL.md`. `architecture-grpc-rules.md` **không áp dụng**: người dùng chọn monolith REST.
- Không dùng Lombok. DTO viết bằng `record`. Inject qua constructor. Có JavaDoc cho class và method public. Không có chuỗi ma thuật (tên cột, trạng thái, thông báo) trong logic: đặt trong `common.Constants` hoặc enum của module. Ngày tháng dùng `common.time.DateRanges` (zone `Asia/Ho_Chi_Minh`). Khoảng thời gian dùng nửa mở `[start, end)`.
- JSON khớp chính xác kiểu `@/domain` của FE: camelCase, enum là chuỗi chữ thường như FE (ví dụ `"valid"`, `"in_transit"`), id là chuỗi, ngày là ISO-8601 có offset, tiền là số nguyên VND.
- Thông báo lỗi nghiệp vụ (tiếng Việt, trùng với mock): `Hết vé`, `Mã giảm giá không hợp lệ`, `Chưa mở bán`, `Đã đóng bán`, `Không tìm thấy <đối tượng>`. Trả về `ProblemDetail` (RFC 9457) với `detail` là chuỗi trên. Mã trạng thái: 400 validate, 401 chưa xác thực, 403 không có quyền, 404 không tìm thấy, 409 xung đột nghiệp vụ.
- Check-in với vé không hợp lệ **không phải lỗi**: trả 200 `{ok:false, reason, ticket?}`, giống mock.
- Security: chỉ dùng `authorizeHttpRequests` + `requestMatchers`. Public chỉ gồm `/api/v1/auth/**`, `/actuator/health`, và ở profile `dev` thêm `/swagger-ui/**`, `/v3/api-docs/**`. Cấm `antMatchers`, `permitAll` rộng, AJP, default typing.
- Frontend: các test hiện có (≥ 400) phải xanh ở chế độ mock. `VITE_API_MODE` mặc định là `mock`.

## Ánh xạ `Api` → REST (prefix `/api/v1`)

| Api | HTTP |
|---|---|
| auth (mới) | `POST /auth/demo-login {userId}` → `{token, user}` |
| system (mới) | `POST /system/reset` (admin/organizer) |
| events.list/get/create | `GET /events?status=` · `GET /events/{id}` · `POST /events` |
| milestones.list/get | `GET /milestones?eventId=` · `GET /milestones/{id}` |
| tasks.list/get/updateStatus | `GET /tasks?eventId=&assigneeStaffId=&status=` · `GET /tasks/{id}` · `PATCH /tasks/{id}/status {status}` |
| program.list/get/rooms/speakers/upsertSession | `GET /sessions?eventId=&roomId=` · `GET /sessions/{id}` · `GET /rooms?eventId=` · `GET /speakers` · `PUT /sessions` |
| attendees.list/get/toggleSchedule/importMany | `GET /attendees?eventId=&segment=` · `GET /attendees/{id}` · `POST /attendees/{id}/schedule/{sessionId}/toggle` · `POST /events/{eventId}/attendees/import` |
| tickets.list/get/ticketTypes/discountCodes | `GET /tickets?eventId=&attendeeId=&status=` · `GET /tickets/{id}` · `GET /ticket-types?eventId=` · `GET /discount-codes?eventId=` |
| orders.list/get/purchase | `GET /orders?eventId=&attendeeId=` · `GET /orders/{id}` · `POST /orders/purchase` → `{order, tickets}` |
| checkins.list/get/checkIn | `GET /checkins?eventId=&staffId=` · `GET /checkins/{id}` · `POST /checkins` |
| staff.list/get/shifts/assignShift/reportIncident | `GET /staff?eventId=` · `GET /staff/{id}` · `GET /shifts?staffId=&zoneId=` · `POST /shifts` · `POST /incidents` |
| vendors.* | `GET /vendors?vendorId=` · `GET /vendors/{id}` · `GET /vendor-contracts?eventId=&vendorId=` · `GET /vendor-deliveries?eventId=&vendorId=&contractId=` · `PATCH /vendor-deliveries/{id}/status` |
| sponsors.* | `GET /sponsors?sponsorId=` · `GET /sponsors/{id}` · `GET /sponsorships?eventId=&sponsorId=` · `GET /sponsor-benefits?sponsorshipId=&sponsorId=` · `GET /booth-visits?sponsorId=` · `PATCH /sponsorships/{id}/stage` · `PATCH /sponsor-benefits/{id} {done}` |
| budget.* | `GET /budget-items?eventId=` · `GET /budget-items/{id}` · `GET /incomes?eventId=` · `PUT /budget-items` |
| feedback.* | `GET /feedback?eventId=&attendeeId=` · `GET /feedback/{id}` · `POST /feedback` |
| iot.* | `GET /devices?eventId=&zoneId=` · `GET /devices/{id}` · `GET /zones?eventId=` · `GET /readings?eventId=&zoneId=` · `POST /readings` (204) |
| ai.* | `GET /ai/forecast?eventId=` · `GET /ai/recommendations?attendeeId=&limit=` · `GET /ai/staffing?eventId=` · `GET /ai/feedback-summary?eventId=` · `POST /ai/chat {eventId, question}` → `{answer}` |
| users.list/get | `GET /users?role=` · `GET /users/{id}` |
| audit.list/get | `GET /audit-logs?userId=&limit=` · `GET /audit-logs/{id}` |

`actorId` không truyền trong body: server lấy từ JWT. Các tham số scoping (`vendorId`, `sponsorId`, `attendeeId`, `staffId`) bị **ghi đè bởi id gắn với JWT** khi role là vendor, sponsor, attendee hoặc staff.

## Review Focus

1. **Vượt quyền phạm vi dữ liệu:** vendor gọi `GET /vendor-contracts?vendorId=<id của vendor khác>` vẫn chỉ nhận dữ liệu của mình; `GET /vendor-contracts/{id}` của vendor khác trả 404. Test ở Task B10.
2. **Hai người mua đồng thời vé cuối cùng:** đúng một đơn thành công, đơn còn lại nhận 409 `Hết vé`, `sold` không vượt `quota`. Test đồng thời ở Task B8 (khoá `PESSIMISTIC_WRITE` trên ticket_type).
3. **Hai cổng quét cùng một vé cùng lúc:** chỉ một lần `ok:true`, lần kia `already_used`, chỉ có một bản ghi check-in. Test đồng thời ở Task B9 (khoá dòng ticket + unique `check_in.ticket_id`).
4. **JWT hết hạn/sai chữ ký:** trả 401 dạng `ProblemDetail`, FE ở chế độ http xoá session và chuyển về `/login`. Test ở Task B5 và Task B13.
5. **Backend không chạy khi FE ở chế độ http:** trang hiện `ErrorState` "Không kết nối được máy chủ" có nút thử lại, không bị trắng màn hình; trang đăng nhập báo lỗi rõ ràng. Test ở Task B13.

---

### Task B1: Scaffold backend + nền tảng chung

**Files:** Create `smart-event-api/{pom.xml, mvnw, mvnw.cmd, .mvn/wrapper/*, docker-compose.yml, .gitignore, README.md}`, `src/main/java/vn/nhom10/smartevent/SmartEventApplication.java`, `common/Constants.java`, `common/time/DateRanges.java`, `common/error/{ApiException.java, ErrorCode.java, GlobalExceptionHandler.java}`, `src/main/resources/application.yml` (+ `application-dev.yml`, `application-test.yml`), `src/test/java/.../support/PostgresIntegrationTest.java`. Tests: `DateRangesTest`, `GlobalExceptionHandlerTest`, `ApplicationSmokeIT`.

**Interfaces (Produces):**
- `ErrorCode` enum `{VALIDATION(400), UNAUTHORIZED(401), FORBIDDEN(403), NOT_FOUND(404), CONFLICT(409)}`; `ApiException(ErrorCode code, String detail)`; factory `ApiException.notFound(String entityLabel)` → detail `"Không tìm thấy " + entityLabel`.
- `GlobalExceptionHandler` (`@RestControllerAdvice`) map `ApiException` và `MethodArgumentNotValidException` → `ProblemDetail`. `type` là `about:blank`, `detail` là chuỗi tiếng Việt; lỗi validate có thêm thuộc tính `errors: {field: message}`.
- `DateRanges`: `ZONE = ZoneId.of("Asia/Ho_Chi_Minh")`; `startOfDay(Instant)`, `startOfNextDay(Instant)`, `overlaps(Instant aStart, Instant aEnd, Instant bStart, Instant bEnd)` (nửa mở), `localDate(Instant)`, `shift(Instant, Duration)`.
- `PostgresIntegrationTest`: class abstract dùng Testcontainers `postgres:16-alpine` với `@ServiceConnection`, chạy profile `test`.
- `docker-compose.yml`: service `db` (`postgres:16-alpine`, cổng `5433:5432`, volume tên `smartevent-db`).

- [ ] **Step 1:** `mvn -B archetype`-free: viết `pom.xml` với parent `spring-boot-starter-parent` 3.4.x, `java.version` 21, các dependency trong Tech Stack, plugin `spotless-maven-plugin` (palantir, `check` gắn `verify`), surefire (`*Test`) + failsafe (`*IT`). Tạo wrapper: `JAVA_HOME=... mvn -N wrapper:wrapper`.
- [ ] **Step 2: Tests (đỏ):** `DateRangesTest`: `startOfNextDay(2026-11-23T20:00:00Z)` == `2026-11-24T00:00+07:00` (instant `2026-11-23T17:00:00Z`); `overlaps(9-10, 10-11) == false`; `overlaps(9-10, 9:30-10:30) == true`. `GlobalExceptionHandlerTest` (MockMvc standalone với controller giả ném `ApiException.notFound("vé")`): status 404, `$.detail == "Không tìm thấy vé"`. `ApplicationSmokeIT extends PostgresIntegrationTest`: `GET /actuator/health` → `UP`. Mọi test có comment `Given / Arrange`, `When / Act`, `Then / Assert`.
- [ ] **Step 3:** Code cho test xanh. `JAVA_HOME=... ./mvnw -B verify` → BUILD SUCCESS, có cả spotless check (Docker phải đang chạy cho IT).
- [ ] **Step 4:** Commit `feat(api): scaffold Spring Boot backend, error model, DateRanges`.

### Task B2: Schema + entity/repository nhóm sự kiện, vé, check-in

**Files:** `src/main/resources/db/migration/V1__core.sql`; module `event/`, `program/`, `attendee/`, `ticketing/`, `checkin/`, `admin/` gồm entity + repository. Test: `CoreSchemaIT`.

**Interfaces:** Các bảng `app_user, event, milestone, plan_task, room, speaker, session, session_speaker, attendee, attendee_interest, attendee_schedule, ticket_type, discount_code, purchase_order, order_item, ticket, check_in, audit_log`, cột tương ứng các field trong `src/domain/*.ts`. PK là `varchar(64)` (giữ id kiểu seed). Enum lưu `varchar` theo giá trị chữ thường của FE, map bằng `AttributeConverter` riêng cho từng enum (enum Java có `code()` / `fromCode(String)`). FK đầy đủ. Unique `ticket(code)`, `discount_code(event_id, code)`, `check_in(ticket_id)`. Index cột `event_id` và các cột lọc trong bảng ánh xạ ở trên. Repository có method dùng **interface/record projection** cho các list (không trả entity đầy đủ ra ngoài service).
- [ ] **Step 1: Test (đỏ):** `CoreSchemaIT`: Flyway migrate chạy được; lưu một event + ticket_type + attendee + ticket rồi đọc lại; ticket trùng `code` → `DataIntegrityViolationException`; check-in trùng `ticket_id` → `DataIntegrityViolationException`.
- [ ] **Step 2:** Viết migration + entity + converter + repository. **Step 3:** `./mvnw -B verify` xanh. **Step 4:** Commit `feat(api): core schema and persistence`.

### Task B3: Schema + entity/repository nhóm vận hành và đối tác

**Files:** `V2__operations.sql`; module `staff/`, `vendor/`, `sponsor/`, `budget/`, `feedback/`, `iot/` gồm entity + repository. Test: `OperationsSchemaIT`.

**Interfaces:** Các bảng `staff, shift, zone, device, reading (pk device_id + at), vendor, vendor_contract, vendor_delivery, sponsor, sponsorship, sponsor_benefit, booth_visit, budget_item, income, feedback, feedback_session_rating`. Áp dụng cùng quy ước với Task B2. Repository `ReadingRepository.deleteOlderThanLatestN(deviceId, 60)` dùng native SQL với window function.
- [ ] Các bước giống Task B2. Test: chèn 65 reading cho một device rồi trim → còn 60, giữ 60 bản ghi mới nhất. Commit `feat(api): operations schema and persistence`.

### Task B4: Seed dùng chung + nạp lại theo ngày + reset

**Files:** FE: `smart-event-web/scripts/export-seed.mjs` (npm script `export-seed`: chạy `buildSeed(anchor)` qua `vite-node` hoặc `tsx`, ghi `smart-event-api/src/main/resources/seed/seed.json` gồm `{anchorDate: 'yyyy-MM-dd', db}`). BE: `system/{DemoDataLoader.java, SeedShifter.java, SystemController.java, DailyReseedJob.java}`. Tests: `SeedShifterTest`, `DemoDataLoaderIT`, `SystemControllerIT`.

**Interfaces:** `SeedShifter.shift(JsonNode db, LocalDate anchor, LocalDate today) → JsonNode`: cộng `Duration.ofDays(today - anchor)` vào **mọi** field ISO date-time (nhận diện theo tên field có trong danh sách hằng `SeedShifter.DATE_FIELDS`, không dùng regex đoán giá trị). `DemoDataLoader.load(today)` xoá dữ liệu theo thứ tự FK ngược rồi chèn theo thứ tự FK (một transaction, batch insert JDBC `jdbcTemplate.batchUpdate`, không lặp từng dòng), lưu `seeded_on` vào bảng `system_state`. `@EventListener(ApplicationReadyEvent)` nạp seed nếu `seeded_on != today` (profile `dev`,`demo`). `DailyReseedJob` `@Scheduled(cron = "0 5 0 * * *", zone = "Asia/Ho_Chi_Minh")`. `POST /system/reset` (admin/organizer) gọi `load(today)` và trả 204.
- [ ] **Step 1: Tests (đỏ):** `SeedShifterTest`: với anchor 2026-11-23 và today 2026-11-25, `event.startAt` lùi/tiến đúng 2 ngày; field ngoài `DATE_FIELDS` giữ nguyên. `DemoDataLoaderIT`: sau `load` có 300 attendee của e1, vé `VTS-DEMO-01` trạng thái `valid`, `TECH20` tồn tại; gọi `load` lần hai cho cùng kết quả (idempotent). `SystemControllerIT` để Task B5 bổ sung auth; tạm thời test service.
- [ ] **Step 2:** FE: `npm run export-seed`, commit seed.json (anchor = ngày chạy). **Step 3:** BE code → xanh. **Step 4:** Commit `feat(api): shared seed with daily date shifting and reset`.

### Task B5: Security — demo login, JWT, ma trận quyền, scoping

**Files:** `common/security/{Role.java, ModuleKey.java, Permissions.java, SecurityConfig.java, JwtService.java, CurrentUser.java, CurrentUserResolver.java, Scope.java}`, `admin/AuthController.java`. Tests: `PermissionsTest`, `PermissionsParityTest`, `AuthControllerIT`, `SecurityIT`.

**Interfaces:**
- `Role` enum (code chữ thường: admin, organizer, staff, attendee, sponsor, vendor). `ModuleKey` enum (14 key của FE). `Permissions.can(Role, ModuleKey, Action)`, ma trận **sao y** `src/lib/permissions.ts`.
- `JwtService.issue(User) → String` (HS256, khoá `smartevent.jwt.secret` ≥ 32 byte lấy từ cấu hình, TTL 12 giờ, claim `role`, `vendorId`, `sponsorId`, `staffId`, `attendeeId`). Giải mã bằng `NimbusJwtDecoder.withSecretKey`.
- `CurrentUser` record (`id, role, vendorId, sponsorId, staffId, attendeeId`), tiêm qua `@AuthenticationPrincipal`-style resolver.
- `Scope.vendorId(CurrentUser, String requested)` và tương tự cho sponsor/attendee/staff: role vendor luôn trả `user.vendorId()`, bỏ qua `requested`; role khác trả `requested`.
- Kiểm tra quyền dùng `@PreAuthorize("@perm.can(authentication, 'budget', 'manage')")` qua bean `perm`.
- `POST /auth/demo-login {userId}` → `{token, user}`; userId không tồn tại → 404.
- [ ] **Step 1: Tests (đỏ):** `PermissionsTest`: `can(VENDOR, BUDGET, VIEW) == false`; `can(ORGANIZER, BUDGET, MANAGE) == true`; `can(STAFF, CHECKIN, MANAGE) == true`. `PermissionsParityTest`: đọc `../smart-event-web/src/lib/permissions.ts`, parse khối `PERMISSIONS` bằng regex có kiểm soát, so khớp từng ô với ma trận Java (test fail nếu hai bên lệch). `SecurityIT`: không có token → 401 ProblemDetail; token hết hạn hoặc sai chữ ký → 401; vendor gọi endpoint budget → 403; `/actuator/health` public. `AuthControllerIT`: login `u-vendor` → token có claim `vendorId=v-01`.
- [ ] **Step 2–3:** Code → xanh; `SystemController.reset` gắn quyền. **Step 4:** Commit `feat(api): demo login, JWT and permission matrix`.

### Task B6: Port rule nghiệp vụ thuần

**Files:** `ticketing/rule/{CheckInValidator.java, PricingRules.java, SalesWindow.java}`, `program/rule/SessionConflicts.java`, `budget/rule/BudgetSummary.java`, `feedback/rule/NpsCalculator.java`, `iot/rule/ZoneLoad.java`, `vendor/rule/DeliveryFlow.java`. Test: mỗi class có một `*Test`.

**Interfaces + giá trị test (lấy từ test FE, giữ nguyên số):**
- `CheckInValidator.validate(String code, String eventId, Optional<TicketView> ticket) → CheckInResult(ok, reason, ticket)`. Reason là enum `{EMPTY, NOT_FOUND, WRONG_EVENT, CANCELLED, ALREADY_USED}` với code `empty|not_found|wrong_event|cancelled|already_used`. Thứ tự kiểm tra: empty → not_found → wrong_event → cancelled → already_used → ok. Mã được trim và so sánh không phân biệt hoa thường.
- `PricingRules.total(List<Line>, Optional<Discount>)`: `subtotal - round(subtotal*percent/100)`, test 2 dòng × giá 1.000.000 với TECH20 → `1.600.000`. `SalesWindow.check(TicketType, Instant now)` ném `ApiException(CONFLICT, "Chưa mở bán")` hoặc `"Đã đóng bán"`.
- `SessionConflicts.find(List<SessionView>)`: 09:00–10:00 và 09:30–10:30 cùng phòng → 1 kind ROOM; 09:00–10:00 và 10:00–11:00 → 0.
- `BudgetSummary.of(items, incomes)`: `[{100,120},{200,50}]`, income 400 → planned 300, actual 170, balance 230, usedPct ≈ 56.67, overItems 1; danh sách rỗng → usedPct 0.
- `NpsCalculator.compute([10,9,8,6,0]).nps == 0`; mảng rỗng → 0.
- `ZoneLoad.of(70,100) == BUSY`; `(95,100) == OVER`; `(0,0) == NORMAL`.
- `DeliveryFlow.next(SCHEDULED) == IN_TRANSIT` … `next(INSTALLED)` rỗng.
- [ ] TDD từng class → `./mvnw -B verify` → commit `feat(api): port pure business rules`.

### Task B7–B12: Module REST

Áp dụng chung cho các task B7–B12:
- Mỗi module có `XxxController` (`@RestController @RequestMapping("/api/v1")`, chỉ map và kiểm quyền), `XxxService` (public, có JavaDoc, `@Transactional(readOnly = true)` cho đọc), DTO `record` mang đúng tên field của FE, mapper tĩnh `XxxMapper`.
- Mọi mutation ghi `AuditLog` qua `AuditService.record(actorId, action, target)` (component chung trong `admin/`, các module gọi một chiều tới nó). Không có service nào gọi ngược lại module đã gọi nó.
- List dùng projection và lọc trong SQL (không lọc trong Java sau khi tải hết). Không query trong vòng lặp: gom theo id rồi dùng `findAllById` hoặc `IN`, dựng `Map` để tra cứu.
- Mỗi task có **IT dạng contract** (`*ApiIT extends PostgresIntegrationTest`, seed đã nạp, gọi bằng `TestRestTemplate` với JWT của user demo). Các IT tái hiện đúng hành vi các test FE tương ứng trong bảng dưới. Service có unit test với Mockito cho nhánh lỗi (`verify(repo, never()).save(...)` khi input sai).
- Kết thúc: `./mvnw -B spotless:apply verify` xanh, commit `feat(api): <modules>`.

| Task | Module | Hành vi bắt buộc + test |
|---|---|---|
| B7 | events, milestones, tasks, program | Tạo sự kiện validate `endAt > startAt` ("Thời gian kết thúc phải sau thời gian bắt đầu"); `PATCH /tasks/{id}/status`; `PUT /sessions` tạo hoặc sửa; danh sách sự kiện mới tạo rỗng các list con. |
| B8 | attendees, tickets, orders | `POST /orders/purchase`: TECH20 → tổng giảm 20%, `sold` và `used` tăng, sinh vé `VTS-xxxx` tiếp nối, ghi `income` ticket; quota → 409 "Hết vé"; cửa sổ bán vé; **test đồng thời** (Review Focus 2: 2 thread mua vé cuối → đúng 1 thành công). `POST /events/{id}/attendees/import` all-or-nothing. Toggle lịch cá nhân. Scoping attendee. |
| B9 | checkins, staff (shifts, incidents) | `POST /checkins` cho `VTS-DEMO-01`: lần 1 ok, lần 2 `already_used`, `abc` → `not_found`, vé của e2 → `wrong_event`, vé đã huỷ → `cancelled`, mã rỗng → `empty`. **Test đồng thời** (Review Focus 3). `POST /shifts`, `POST /incidents` ghi audit `incident.report`. Scoping staff. |
| B10 | vendors, sponsors | Scoping vendor/sponsor (**Review Focus 1**, gồm cả truy cập theo id của bên khác → 404); `PATCH /vendor-deliveries/{id}/status` chỉ cho phép chuyển sang bước kế tiếp theo `DeliveryFlow` (bước khác → 409); `PATCH /sponsorships/{id}/stage`; `PATCH /sponsor-benefits/{id}`. |
| B11 | budget, feedback, iot, users, audit | `PUT /budget-items` (planned, actual là số nguyên ≥ 0); feedback validate nps 0–10 bắt buộc, rating 1–5; `POST /readings` cập nhật `lastSeen` / chuyển online và trim còn 60 bản ghi; audit sắp xếp mới nhất trước, có `limit`. |
| B12 | analytics (AI mô phỏng) | Port `src/simulators/ai.ts`: forecast (hồi quy tuyến tính × 0,82), recommend (khớp token chuẩn hoá bỏ dấu, bỏ phiên trùng lịch), staffing (1 nhân sự / 50 người, dùng reading mới nhất của mỗi zone), summarize (từ điển từ khoá), chat (nhận diện intent, check-in xét trước người tham dự; câu "doanh thu" trả "Tổng thu hiện tại của <event> là X (vé: Y, tài trợ: Z…)"). IT so kết quả với output của FE cho cùng seed: FE xuất `ai-golden.json` bằng `npm run export-ai-golden`, BE đối chiếu file này. |

### Task B13: Frontend — HTTP client + chuyển chế độ

**Files:** FE: `src/api/http/{client.ts, index.ts, resources/*.ts}`, `src/api/index.ts` (chọn theo `import.meta.env.VITE_API_MODE`), `src/api/auth.ts` (`login(userId)`, `logout()`), sửa `LoginPage` và `stores/session.ts` (lưu token khi ở chế độ http), `UserMenu` (reset gọi `/system/reset` khi ở http), `.env.example`, `src/api/http/*.test.ts`, `src/api/contract/contract.test.ts`.

**Interfaces:** `createHttpApi(baseUrl: string, getToken: () => string | null, onUnauthorized: () => void): Api`. `ProblemDetail.detail` được chuyển thành `new Error(detail)`. Lỗi mạng chuyển thành `new Error('Không kết nối được máy chủ')`. 401 gọi `onUnauthorized` (xoá session rồi điều hướng `/login`). Nhóm `iot.readings` ở chế độ http đặt `refetchInterval: 3000`.
- [ ] **Step 1: Tests (đỏ):**
  - Unit test client với `fetch` mock: 401 → gọi `onUnauthorized` (Review Focus 4); lỗi mạng → message "Không kết nối được máy chủ" (Review Focus 5); ProblemDetail 409 "Hết vé" → `Error('Hết vé')`.
  - `contract.test.ts` chạy cùng một bộ kịch bản trên `createMockApi` và trên `createHttpApi` với `fetch` trỏ tới backend thật. Kịch bản: mua TECH20, check-in hai lần, vendor scoping, chat "doanh thu". Phần http chỉ chạy khi có `CONTRACT_API_URL`, nếu không thì skip có ghi log. Test component: chế độ http mà backend không chạy → Dashboard hiện ErrorState.
- [ ] **Step 2:** Code. **Step 3:** `npm run test && npm run typecheck && npm run lint && npm run build` xanh. Chạy backend (`docker compose up -d`, `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`) rồi chạy `CONTRACT_API_URL=http://localhost:8080/api/v1 npx vitest run src/api/contract` → xanh. **Step 4:** Commit `feat(web): http api client and mode switch`.

### Task B14: Demo end-to-end trên backend thật + tài liệu chạy

**Files:** FE `scripts/demo-screenshots.mjs` (thêm cờ `--api http`: script tự khởi động backend nếu chưa chạy, build FE với `VITE_API_MODE=http`), `smart-event-api/README.md`, `smart-event-web/README.md` (thêm mục chạy với backend), `ROOT/2.San_pham/README.md` (hướng dẫn tổng: chạy DB, API, Web).
- [ ] `npm run screenshots -- --api http --out <tmp>`: 6 bước demo chạy qua, không có lỗi page/console. Ghi kết quả vào report. Không ghi đè bộ ảnh trong `tools/screenshots` trừ khi ảnh tốt hơn (vì giống hệt nhau thì giữ nguyên).
- [ ] README backend gồm: yêu cầu (JDK 21 kèm cách đặt `JAVA_HOME` trên Windows, Docker), lệnh chạy, profile, Swagger `http://localhost:8080/swagger-ui.html`, tài khoản demo, bảng endpoint (ánh xạ ở trên), quy chuẩn code (Spotless, rules, lệnh `spotless:apply`), cấu trúc package.
- [ ] Commit `docs: chạy full-stack SmartEvent`.

### Task B15: Cập nhật hồ sơ theo backend thật

**Files:** `tools/office/content/*` (WBS phase 6: các dòng backend/API/tích hợp FE chuyển sang "Hoàn thành"/"Đang làm" với ngày thực tế ≤ 10/12/2026; IoT/AI thật, UAT, triển khai, đào tạo, nghiệm thu vẫn "Kế hoạch"; `PROTOTYPE` thêm số test backend; EVM tính lại), `tools/office/diagrams/{architecture.svg, deployment.svg}`, sequence check-in (`.mmd`), `content/report/p0x.mjs` (kiến trúc modular monolith REST; mục Lập trình: backend đã code, danh sách API, quy chuẩn Spotless/rules; Kiểm thử: thêm test backend + contract test; Kết quả tại 10/12; sửa các chỗ nói "backend theo kế hoạch"), `build-slides.mjs` (slide 8 kiến trúc, slide 9 kết quả). Rebuild cả 4 file.
- [ ] **Test (đỏ):** thêm test vào content/report: không còn câu "chưa có backend" hoặc tương tự (giữ một danh sách regex trong test); kiến trúc nhắc tới "Spring Boot", "PostgreSQL", "REST" và **không** còn "gRPC"; status các dòng WBS backend nhất quán với PHASES và ngày báo cáo (phase 6 trộn trạng thái thì `statusOf` theo từng dòng, nên cập nhật quy tắc dẫn xuất và test của nó).
- [ ] Rebuild (`npm run build` trong tools/office) → `node check.mjs` exit 0 → render kiểm tra trang kiến trúc, trang kết quả, slide 8 và 9.
- [ ] Commit `docs: cập nhật hồ sơ theo backend Java`.

### Task B16: Rà soát chéo cuối (Task 28 cũ)

- [ ] `node tools/office/check.mjs` exit 0. FE: `npm run test && npm run typecheck && npm run lint && npm run build` xanh. BE: `./mvnw -B verify` xanh.
- [ ] Đối chiếu bằng tay giữa báo cáo, slide và xlsx: tổng dự toán, EVM, ngày bắt đầu/kết thúc, số role/phân hệ, trạng thái giai đoạn, số test FE/BE, kiến trúc.
- [ ] Ghi `tools/TODO-nhom.md`: liệt kê mọi `[cần điền]` / `[chèn ảnh]` (file, vị trí), cùng các việc nhóm cần làm (điền thông tin buổi họp 2, quay video, mở Word nhấn F9 cập nhật mục lục, chạy thử PowerPoint).
- [ ] Commit `docs: rà soát chéo hồ sơ + danh sách việc nhóm cần điền`.
