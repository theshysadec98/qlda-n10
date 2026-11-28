# SmartEvent (Nhóm 10) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng prototype web React cho Hệ thống Quản lý Sự kiện Thông minh, có đủ 6 role và 13 phân hệ, rồi viết lại 4 file hồ sơ QLDA (biên bản, phân công, báo cáo, slide) theo đề tài này, nội dung khớp nhau.

**Architecture:** Prototype là SPA Vite + React + TS, chia theo feature. UI chỉ gọi lớp `src/api/` (interface `Api` + bản mock in-memory lưu localStorage) qua TanStack Query, nên sau này thay bằng Spring Boot mà không phải sửa UI. Quy tắc nghiệp vụ là hàm thuần trong `src/lib/domain/`; AI, IoT và NFC nằm trong `src/simulators/`. Hồ sơ Office được sinh bằng script Node trong `tools/office/`. Mọi file đọc chung một nguồn nội dung duy nhất (`content/project.mjs`) nên con số và mốc thời gian không lệch nhau.

**Tech Stack:** Vite 6, React 18, TypeScript 5 (strict), Tailwind CSS 3.4, shadcn/ui (Radix), React Router 6, TanStack Query 5, TanStack Table 8, Zustand 5, React Hook Form + Zod, Recharts, lucide-react, qrcode.react, html5-qrcode, date-fns, Vitest + Testing Library, ESLint + Prettier. Phần tài liệu dùng Node 24 + `pizzip` (docx/pptx XML), `exceljs` (xlsx), `@mermaid-js/mermaid-cli` (vẽ sơ đồ).

**Spec:** `docs/2026-11-23-smart-event-design.md`

## Global Constraints

- Thư mục gốc: `C:\Users\hoang.ly_drjoy\Downloads\QLDAPM_Nhom_10-20261123T014612Z-1-001\QLDAPM_Nhom_10` (gọi là `ROOT`). Windows, Node v24, **không có Python**.
- Prototype đặt ở `ROOT/2.San_pham/smart-event-web/`. Script tài liệu ở `ROOT/tools/office/`. `docs/`, `tools/`, `node_modules/` **không nằm trong bài nộp** (Task 22 viết hướng dẫn đóng gói).
- Git: `git init` ở `ROOT` (Task 1). Commit đầu tiên chứa 4 file Office gốc, đóng vai trò backup. `.gitignore` gồm `node_modules/`, `dist/`, `.DS_Store`.
- UI chỉ có tiếng Việt. Tiền hiển thị theo VND (`1.250.000 ₫`), ngày theo `dd/MM/yyyy`.
- Tên dự án: **"Hệ thống Quản lý Sự kiện Thông minh – SmartEvent"**. Khách hàng giả định: **"Công ty CP Tổ chức Sự kiện Ánh Dương"**. Sự kiện demo chính: **"Vietnam Tech Summit 2026"**.
- 6 role (key / nhãn): `admin` Quản trị hệ thống · `organizer` Ban tổ chức · `staff` Nhân sự / TNV · `attendee` Người tham dự · `sponsor` Nhà tài trợ · `vendor` Nhà cung cấp.
- 13 phân hệ (key): `dashboard, events, program, attendees, tickets, checkin, staff, vendors, sponsors, budget, feedback, iot, analytics`, cộng thêm `admin` (quản trị).
- Thành viên và vai trò giữ đúng như spec §3. Hạn nộp 10/12/2026. Báo cáo là "báo cáo tại 10/12/2026".
- AI, NFC, IoT, thanh toán đều có nhãn "Mô phỏng" trên UI.
- Code: không dùng `any`, file ≤ ~250 dòng, page chỉ ghép component, component không import `src/api/mock*` trực tiếp.
- Ô bỏ trống được phép: `[cần điền]` (trang bìa, tên người dự họp, cộng điểm), `[chèn ảnh]` (ảnh họp).
- Từ cấm trong hồ sơ: `cảng`, `Cảng`, `container`, `Container`, `tàu`, `Tàu`, `cầu bến`, `Smart Port`, `Smart Gate`, `OCR`, `eDO`, `Nguyễn Văn A`, `Trần Văn B`, `Lê Thị C`, `Đỗ Hải D`, `Phạm Lam E`, `Phan Ngoc F`, `Lê Văn B`, `Đỗ Văn C`, `Trần Thị D`, `Nhóm X`.

## Dòng thời gian dự án (nguồn cho `content/project.mjs`)

| # | Giai đoạn | Bắt đầu | Kết thúc | Trạng thái tại 10/12/2026 |
|---|---|---|---|---|
| 1 | Khởi động & lập kế hoạch | 20/11/2026 | 27/11/2026 | Hoàn thành |
| 2 | Khảo sát & thu thập yêu cầu | 23/11/2026 | 30/11/2026 | Hoàn thành |
| 3 | Phân tích (use case, đặc tả) | 30/11/2026 | 04/12/2026 | Hoàn thành |
| 4 | Thiết kế (kiến trúc, ERD, UI) | 01/12/2026 | 09/12/2026 | Hoàn thành |
| 5 | Prototype frontend | 25/11/2026 | 10/12/2026 | Hoàn thành |
| 6 | Lập trình backend & tích hợp | 11/12/2026 | 08/01/2027 | Kế hoạch |
| 7 | Kiểm thử hệ thống & UAT | 11/01/2027 | 29/01/2027 | Kế hoạch |
| 8 | Cài đặt & triển khai | 01/02/2027 | 05/02/2027 | Kế hoạch |
| — | Nghỉ Tết Đinh Mùi | 06/02/2027 | 14/02/2027 | — |
| 9 | Đào tạo & chuyển giao | 15/02/2027 | 19/02/2027 | Kế hoạch |
| 10 | Nghiệm thu & đóng dự án | 22/02/2027 | 26/02/2027 | Kế hoạch |

## Review Focus

1. **Quét một QR không phải vé của hệ thống** (QR bất kỳ, chuỗi rỗng, mã vé của sự kiện khác, vé đã hủy): màn check-in phải báo đúng lý do và không crash. → test ở Task 4 (`validateCheckIn`) và Task 13.
2. **Trình duyệt chặn camera hoặc không có camera** (đang demo trên laptop): màn check-in hiện thông báo, vẫn nhập mã tay và "chạm NFC" được. → test ở Task 13.
3. **localStorage hỏng hoặc từ phiên bản cũ** (JSON lỗi, sai `schemaVersion`): app tự seed lại thay vì trắng màn hình. → test ở Task 6.
4. **Role mở URL không có quyền** (ví dụ vendor gõ `/budget`): chuyển về `/403`, không lộ dữ liệu. → test ở Task 8.
5. **Sự kiện chưa có dữ liệu** (sự kiện vừa tạo bằng wizard): mọi trang hiện `EmptyState`, không có NaN hay chia cho 0 (NPS, tỉ lệ check-in, % ngân sách). → test ở Task 4 (`computeNps([])`, `budgetSummary([],[])`, `checkInRate(0,0)`) và Task 10.

---

## Phần A — Prototype `2.San_pham/smart-event-web`

Mọi lệnh trong Phần A chạy trong thư mục `ROOT/2.San_pham/smart-event-web`.

### Task 1: Scaffold dự án + git

**Files:**
- Create: `ROOT/.gitignore`, `smart-event-web/` (Vite react-ts), `tailwind.config.ts`, `postcss.config.js`, `components.json`, `src/index.css`, `vite.config.ts` (alias `@` → `src`, cấu hình `test` của Vitest với `jsdom` và `setupFiles: ['src/test/setup.ts']`), `src/test/setup.ts`, `.prettierrc`, `eslint.config.js`
- Test: `src/app/App.test.tsx`

**Interfaces:**
- Produces: alias `@/…`; scripts `dev`, `build`, `test`, `lint`, `typecheck` (`tsc -b --noEmit`); `src/components/ui/*` từ shadcn: `button card badge input label select dialog sheet dropdown-menu table tabs textarea toast sonner progress avatar separator tooltip switch checkbox popover command`.

- [ ] **Step 1:** Ở `ROOT`: `git init`, tạo `.gitignore`, `git add -A && git commit -m "chore: snapshot hồ sơ gốc (template Smart Port)"`.
- [ ] **Step 2:** `npm create vite@latest 2.San_pham/smart-event-web -- --template react-ts`, cài Tailwind 3.4 và shadcn (`npx shadcn@latest init`, style `new-york`, base color `slate`), thêm các component ui ở trên, cài các dependency trong Tech Stack. `tsconfig` bật `strict`, `noUncheckedIndexedAccess`.
- [ ] **Step 3: Test smoke** `App.test.tsx`: render `<App/>` → thấy chữ `SmartEvent`.
- [ ] **Step 4:** `npm run test` → PASS; `npm run build` → không lỗi; `npm run lint` → 0 error.
- [ ] **Step 5:** Commit `chore(web): scaffold Vite React TS + Tailwind + shadcn`.

### Task 2: Mô hình dữ liệu (Zod)

**Files:**
- Create: `src/domain/{common,event,program,attendee,ticket,checkin,staff,vendor,sponsor,budget,feedback,iot,user}.ts`, `src/domain/index.ts`
- Test: `src/domain/domain.test.ts`

**Interfaces:**
- Produces (mỗi file có `xxxSchema` + `type Xxx = z.infer<…>`), các trường tối thiểu:
  - `Role = 'admin'|'organizer'|'staff'|'attendee'|'sponsor'|'vendor'`; `User {id,name,email,role,avatarUrl?, vendorId?, sponsorId?, staffId?, attendeeId?}`
  - `Event {id,name,slug,venue,startAt,endAt,status:'draft'|'published'|'ongoing'|'ended',capacity,coverUrl?}`; `Milestone {id,eventId,title,dueAt,done}`; `PlanTask {id,eventId,title,assigneeStaffId?,status:'todo'|'doing'|'review'|'done',startAt,dueAt,priority:'low'|'medium'|'high'}`
  - `Room {id,eventId,name,capacity}`; `Speaker {id,name,title,company}`; `Session {id,eventId,roomId,title,track,startAt,endAt,speakerIds:string[]}`
  - `Attendee {id,eventId,fullName,email,phone,company?,segment:'standard'|'vip'|'student'|'press',createdAt,interests:string[], scheduleSessionIds:string[]}`
  - `TicketType {id,eventId,name,price,quota,sold,salesStart,salesEnd}`; `DiscountCode {id,eventId,code,percent,usageLimit,used}`; `Order {id,eventId,attendeeId,items:{ticketTypeId,qty,unitPrice}[],discountCode?,total,status:'paid'|'pending'|'refunded',createdAt}`; `Ticket {id,code,eventId,ticketTypeId,attendeeId,orderId,status:'valid'|'used'|'cancelled',nfcUid?}`
  - `CheckIn {id,ticketId,eventId,method:'qr'|'nfc'|'manual',gate,staffId,at}`
  - `Staff {id,eventId,fullName,phone,position:'checkin'|'usher'|'tech'|'security'|'medic'|'coordinator',isVolunteer}`; `Shift {id,staffId,zoneId,startAt,endAt,attendedAt?}`
  - `Vendor {id,name,category:'catering'|'av'|'decor'|'printing'|'logistics'|'security',contactName,phone,rating}`; `VendorContract {id,eventId,vendorId,title,value,paid,status:'draft'|'signed'|'delivering'|'completed'}`; `VendorDelivery {id,contractId,item,scheduledAt,status:'scheduled'|'in_transit'|'delivered'|'installed'}`
  - `Sponsor {id,name,logoUrl?,contactName}`; `Sponsorship {id,eventId,sponsorId,tier:'diamond'|'gold'|'silver',amount,stage:'lead'|'negotiating'|'signed'|'paid'}`; `SponsorBenefit {id,sponsorshipId,title,done}`; `BoothVisit {id,sponsorId,attendeeId,at}`
  - `BudgetItem {id,eventId,category:'venue'|'catering'|'av'|'marketing'|'staff'|'decor'|'iot'|'contingency',name,planned,actual}`; `Income {id,eventId,source:'ticket'|'sponsor'|'other',amount,note}`
  - `Feedback {id,eventId,attendeeId,nps:number(0..10),rating:number(1..5),comment,sessionRatings:{sessionId,rating}[],createdAt}`
  - `Zone {id,eventId,name,capacity,x,y,w,h}` (toạ độ % trên sơ đồ); `Device {id,eventId,zoneId,kind:'people_counter'|'temp_sensor'|'nfc_gate'|'beacon',status:'online'|'offline'|'warning',lastSeen}`; `Reading {deviceId,zoneId,at,people?,temperature?}`
  - `AuditLog {id,userId,action,target,at}`
  - `Db` = object chứa mảng của tất cả các thực thể ở trên, cùng `schemaVersion: 1`.
- [ ] **Step 1: Test:** `feedbackSchema.safeParse({…nps:11})` → `success === false`; `ticketSchema.parse(validTicket)` giữ nguyên `code`; `dbSchema` parse một `Db` rỗng hợp lệ.
- [ ] **Step 2:** Chạy test → FAIL. **Step 3:** Viết các schema. **Step 4:** Chạy test → PASS.
- [ ] **Step 5:** Commit `feat(web): domain schemas`.

### Task 3: Ma trận phân quyền

**Files:** Create `src/lib/permissions.ts`; Test `src/lib/permissions.test.ts`

**Interfaces:**
- Produces: `type ModuleKey` (14 key ở Global Constraints); `type Action = 'view'|'manage'`; `PERMISSIONS: Record<Role, Partial<Record<ModuleKey, Action>>>`; `can(role: Role, module: ModuleKey, action?: Action): boolean` (`manage` bao hàm `view`); `modulesFor(role: Role): ModuleKey[]` (theo thứ tự sidebar); `ROLE_LABEL: Record<Role,string>`; `MODULE_META: Record<ModuleKey,{label:string; path:string; icon: LucideIcon}>`.
- Ma trận (m = manage, v = view):
  - admin: dashboard v, iot m, analytics v, admin m, events v
  - organizer: tất cả 13 phân hệ m (trừ `admin`)
  - staff: dashboard v, checkin m, staff v (chỉ của mình), program v, iot v
  - attendee: dashboard v, program v, tickets v (vé của mình), feedback m
  - sponsor: dashboard v, sponsors v (của mình), analytics v (gian hàng của mình)
  - vendor: dashboard v, vendors v (hợp đồng/giao hàng của mình; được đổi trạng thái giao hàng)
- [ ] **Step 1: Test:** `can('vendor','budget') === false`; `can('organizer','budget','manage') === true`; `can('staff','checkin','manage') === true`; `can('attendee','checkin') === false`; `modulesFor('sponsor')` deep-equals `['dashboard','sponsors','analytics']`; mọi role đều có `dashboard`.
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Commit `feat(web): role permission matrix`.

### Task 4: Quy tắc nghiệp vụ thuần

**Files:** Create `src/lib/domain/{checkin,budget,program,feedback,iot,format}.ts`; Test cùng tên `*.test.ts`

**Interfaces (Produces):**
- `validateCheckIn(code: string, eventId: string, db: Pick<Db,'tickets'>): CheckInResult`, với `CheckInResult = {ok:true; ticket:Ticket} | {ok:false; reason:'empty'|'not_found'|'wrong_event'|'already_used'|'cancelled'; ticket?:Ticket}`. Trim và bỏ qua hoa/thường khi so `code`.
- `CHECKIN_REASON_LABEL: Record<reason,string>` (ví dụ `already_used` → "Vé đã được check-in").
- `checkInRate(checkedIn: number, total: number): number` (trả về 0 khi `total` = 0).
- `budgetSummary(items: BudgetItem[], incomes: Income[]): {planned, actual, income, balance, usedPct, overItems: BudgetItem[]}`, trong đó `usedPct` = 0 khi `planned` = 0, `overItems` là các item có `actual > planned`.
- `findSessionConflicts(sessions: Session[]): {a: Session; b: Session; kind:'room'|'speaker'}[]`: chồng giờ (khoảng nửa mở `[start,end)`) trong cùng phòng, hoặc trùng diễn giả.
- `computeNps(scores: number[]): {nps:number; promoters; passives; detractors; total}`: trả về 0 khi mảng rỗng; promoter ≥ 9, detractor ≤ 6.
- `zoneLoad(people: number, capacity: number): {pct:number; level:'normal'|'busy'|'over'}`: busy khi ≥ 70%, over khi ≥ 90%; capacity 0 thì level là `over` nếu `people > 0`.
- `format.ts`: `formatVnd(n)` → `"1.250.000 ₫"`; `formatDate(iso)` → `"dd/MM/yyyy"`; `formatDateTime(iso)` → `"dd/MM/yyyy HH:mm"`.
- [ ] **Step 1: Tests (giá trị chính xác):**
  - `validateCheckIn('  vts-0001 ', 'e1', db)` → `ok:true` với vé `VTS-0001` thuộc `e1` và `valid`; cùng mã đó với `status:'used'` → `reason:'already_used'`; mã của `e2` → `wrong_event`; `''` → `empty`; `'https://abc'` → `not_found`; vé `cancelled` → `cancelled`.
  - `checkInRate(0,0) === 0`; `checkInRate(150,300) === 50`.
  - `budgetSummary([{planned:100,actual:120},{planned:200,actual:50}], [{amount:400}])` → planned 300, actual 170, income 400, balance 230, `usedPct ≈ 56.67`, `overItems.length === 1`; `budgetSummary([],[]).usedPct === 0`.
  - `findSessionConflicts`: 09:00–10:00 và 09:30–10:30 cùng phòng → 1 conflict `room`; 09:00–10:00 và 10:00–11:00 → 0 conflict.
  - `computeNps([10,9,8,6,0])` → `nps === 0` (2 promoter − 2 detractor trên 5 = 0); `computeNps([]).nps === 0`.
  - `zoneLoad(70,100).level === 'busy'`; `zoneLoad(95,100).level === 'over'`; `zoneLoad(0,0).level === 'normal'`.
  - `formatVnd(1250000) === '1.250.000 ₫'`.
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Commit `feat(web): domain rules`.

### Task 5: Dữ liệu mẫu deterministic

**Files:** Create `src/mocks/rng.ts`, `src/mocks/seed/{index,names,events,program,people,commerce,partners,budget,iot,feedback}.ts`; Test `src/mocks/seed/seed.test.ts`

**Interfaces:**
- Consumes: `Db` và các schema của Task 2.
- Produces: `createRng(seed: number): {next():number; int(min,max):number; pick<T>(arr:T[]):T}` (mulberry32); `buildSeed(now?: Date): Db`, mốc thời gian tính tương đối từ `now` (mặc định `new Date()`).
- Nội dung: 3 sự kiện: `e1` "Vietnam Tech Summit 2026" (`ongoing`, hôm nay → +1 ngày, Trung tâm Hội nghị Quốc gia, Hà Nội, sức chứa 1.500), `e2` "Hội chợ Khởi nghiệp Xanh 2027" (`published`, +45 ngày), `e3` "Lễ hội Âm nhạc Mùa Thu 2026" (`ended`, −30 ngày). Riêng `e1` có: khoảng 300 attendee, 8 loại vé (Early Bird, Standard, VIP, Sinh viên, Doanh nghiệp, Workshop, Online, Báo chí), 20 phiên / 5 phòng / 15 diễn giả, 30 nhân sự với ca làm, 10 NCC và hợp đồng, 6 nhà tài trợ (1 diamond, 2 gold, 3 silver), các hạng mục ngân sách tổng dự toán khoảng 2.000.000.000 ₫ (có ít nhất 1 hạng mục vượt), 6 zone + 14 thiết bị, khoảng 40% vé `used` kèm `CheckIn`. `e3` có khoảng 120 feedback. Có 1 user demo cho mỗi role (gắn `vendorId`/`sponsorId`/`staffId`/`attendeeId`). Vé của attendee demo có mã cố định **`VTS-DEMO-01`**, trạng thái `valid`. Mã giảm giá **`TECH20`** (20%, còn lượt) của `e1`.
- [ ] **Step 1: Test:** `buildSeed(fixedNow)` gọi hai lần cho kết quả deep-equal; `dbSchema.parse(seed)` không ném lỗi; mọi `ticket.attendeeId` đều tồn tại trong `attendees`; `findSessionConflicts(seed.sessions)` trả về `[]`; `budgetSummary` của `e1` có `overItems.length ≥ 1`; có vé `VTS-DEMO-01`.
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Commit `feat(web): deterministic seed data`.

### Task 6: Lớp API (interface + mock)

**Files:** Create `src/api/types.ts` (interface `Api`), `src/api/mock/{store,delay,index}.ts`, `src/api/mock/resources/*.ts` (mỗi resource một file), `src/api/index.ts` (export `api: Api`), `src/api/queryKeys.ts`; Test `src/api/mock/mock.test.ts`

**Interfaces:**
- Produces: `interface Api` gồm các nhóm `events, milestones, tasks, program, attendees, tickets, orders, checkins, staff, vendors, sponsors, budget, feedback, iot, users, audit, ai`. Mỗi nhóm có `list(params:{eventId?:string; …})`, `get(id)`, cùng các mutation cần cho UI: `events.create(input)`, `tasks.updateStatus(id,status)`, `orders.purchase({eventId, attendeeId, items, discountCode?}) → {order, tickets}`, `checkins.checkIn({code, eventId, method, gate, staffId}) → CheckInResult & {checkIn?}`, `vendors.updateDelivery(id,status)`, `sponsors.updateStage(id,stage)`, `budget.upsertItem(item)`, `feedback.submit(input)`, `attendees.toggleSchedule(attendeeId, sessionId)`, `program.upsertSession(s)`. `ai.*` uỷ quyền cho simulators (Task 7).
- `store.ts`: `loadDb(): Db` đọc `localStorage['smartevent.db']`. Nếu thiếu, JSON lỗi, `schemaVersion !== 1` hoặc parse Zod lỗi thì gọi `buildSeed()` và ghi lại. Có thêm `saveDb(db)`, `resetDb(): Db`, `subscribe(fn)` (để IoT ticker và query invalidation dùng).
- `delay.ts`: `withLatency<T>(fn): Promise<T>`, độ trễ 150–400 ms; khi `import.meta.env.MODE === 'test'` thì 0 ms.
- `queryKeys.ts`: factory `qk.events.list(params)`, …
- Mọi mutation ghi `AuditLog` và gọi `saveDb`.
- [ ] **Step 1: Tests:** `checkIn` với `VTS-DEMO-01` lần đầu → `ok:true`, ticket chuyển `used`, có 1 bản ghi `CheckIn`; lần hai → `already_used`. `orders.purchase` với mã giảm giá 20% → `total` đúng, `sold` tăng, sinh vé `valid`; vượt `quota` → reject `Error('Hết vé')`. `localStorage['smartevent.db'] = '{bad'` rồi `loadDb()` → trả về seed hợp lệ. `schemaVersion: 0` → seed lại. `resetDb()` trả lại vé `VTS-DEMO-01` về `valid`.
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Commit `feat(web): api interface + mock implementation`.

### Task 7: Simulators (AI / IoT / NFC)

**Files:** Create `src/simulators/{iot,nfc,ai}.ts`; Test `src/simulators/simulators.test.ts`

**Interfaces:**
- `startIotSimulator(opts:{eventId; intervalMs?: number /*3000*/; onTick:(r: Reading[])=>void}): () => void` (hàm dừng). Số người của mỗi zone biến thiên ngẫu nhiên nhưng có quán tính, cộng thêm số check-in mới. Zone "Sảnh chính" có lúc vượt 90%.
- `simulateNfcTap(ticket: Ticket): string`: trả về `code` của vé gắn với `nfcUid` (chọn vé từ dropdown "Thẻ NFC mẫu").
- `ai.ts` (rule-based, deterministic, dữ liệu vào là `Db`):
  - `forecastAttendance(db, eventId): {date:string; predicted:number; actual?:number}[]`: hồi quy tuyến tính trên số đăng ký theo ngày, kéo đến ngày sự kiện, rồi nhân tỉ lệ show-up 0,82.
  - `recommendSessions(db, attendeeId, limit=3): {session; score; reason:string}[]`: chấm điểm theo `interests` ∩ `track`, bỏ qua phiên trùng giờ với lịch cá nhân.
  - `suggestStaffing(db, eventId, readings): {zoneId; current:number; suggested:number; reason}[]`: 1 nhân sự cho mỗi 50 người; chỉ trả về các zone đang thiếu.
  - `summarizeFeedback(db, eventId): {positives:string[]; negatives:string[]; topics:{topic; count; sentiment:'pos'|'neg'}[]; summary:string}`: dùng từ điển từ khoá tiếng Việt (ví dụ "âm thanh", "xếp hàng", "đồ ăn", "diễn giả", "wifi").
  - `chat(db, eventId, question): string`: nhận diện ý định bằng từ khoá ("bao nhiêu người", "doanh thu", "ngân sách", "phiên tiếp theo", "check-in") rồi trả lời bằng số liệu thật của `db`. Không nhận ra thì trả về câu gợi ý các câu hỏi mẫu.
- [ ] **Step 1: Tests:** `recommendSessions` không trả về phiên trùng giờ với lịch của attendee; `chat(db,'e1','doanh thu')` chứa chuỗi `formatVnd(tổng income e1)`; `summarizeFeedback` của `e3` có `topics.length ≥ 3`; `startIotSimulator` dùng `vi.useFakeTimers()`, tiến 3000 ms thì `onTick` được gọi 1 lần, gọi hàm dừng rồi tiến tiếp thì không gọi thêm.
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Commit `feat(web): AI/IoT/NFC simulators`.

### Task 8: App shell, đăng nhập demo, route guard, component dùng chung

**Files:**
- Create: `src/app/{App,router,providers}.tsx`, `src/app/layout/{AppLayout,Sidebar,Topbar,EventSwitcher,RoleSwitcher}.tsx`, `src/app/guards/RequireModule.tsx`, `src/stores/session.ts`, `src/features/auth/LoginPage.tsx`, `src/app/pages/{ForbiddenPage,NotFoundPage}.tsx`, `src/components/{PageHeader,StatCard,DataTable,EmptyState,StatusBadge,SimulatedBadge,ErrorState,LoadingState,ConfirmDialog}.tsx`
- Test: `src/app/guards/RequireModule.test.tsx`, `src/app/layout/Sidebar.test.tsx`

**Interfaces:**
- `useSession()` (Zustand + persist `smartevent.session`): `{user: User|null; eventId: string; login(userId); logout(); setEvent(id)}`.
- Route: `/login`, `/` (redirect về `/dashboard`), mỗi module có `MODULE_META[k].path` bọc trong `<RequireModule module=k>`, cộng thêm `/403` và `*`. Mỗi feature export `routes: RouteObject[]`, router gom lại. Các page dùng `React.lazy`.
- `DataTable<T>({columns, data, searchPlaceholder?, toolbar?})` dùng TanStack Table: tìm kiếm, sắp xếp, phân trang 10/20/50.
- Topbar: EventSwitcher, RoleSwitcher (đổi nhanh sang user demo của role khác), chuông cảnh báo IoT, menu user có mục "Đặt lại dữ liệu demo" (gọi `resetDb` rồi `queryClient.clear()`).
- Login: 6 thẻ role (icon, tên, mô tả 1 dòng lấy từ spec §5.1).
- `ErrorBoundary` ở mức route trả về `ErrorState`.
- [ ] **Step 1: Tests:** vendor đăng nhập rồi vào `/budget` → render `ForbiddenPage`; chưa đăng nhập vào `/dashboard` → chuyển về `/login`; Sidebar với role `sponsor` chỉ có 3 mục Dashboard, Tài trợ, Phân tích.
- [ ] **Step 2–4:** FAIL → viết code → PASS. Chạy `npm run dev`, mở trình duyệt, đăng nhập lần lượt cả 6 role.
- [ ] **Step 5:** Commit `feat(web): app shell, demo login, guards`.

### Task 9–20: Các phân hệ

Áp dụng chung cho mỗi task:
- Thư mục `src/features/<key>/` gồm `routes.tsx`, `pages/`, `components/`, `hooks.ts` (bọc `useQuery`/`useMutation` quanh `api`, dùng `qk`). Form dùng RHF + `zodResolver`. Mutation thành công thì toast và invalidate query liên quan.
- Mỗi task có ít nhất **1 test component** (Testing Library + `QueryClientProvider` thật + mock API đã seed) cho hành vi chính được nêu, và trang phải hiện `EmptyState` khi danh sách rỗng.
- Kết thúc mỗi task: `npm run test && npm run typecheck && npm run lint` đều xanh, kiểm tra bằng mắt trong trình duyệt, rồi commit `feat(web): <module>`.

| Task | Module | Màn hình / hành vi | Test bắt buộc |
|---|---|---|---|
| 9 | `dashboard` | Mỗi role một dashboard. Organizer: KPI (vé bán, doanh thu, check-in % kèm số realtime, ngân sách dùng %), biểu đồ đăng ký 14 ngày, cảnh báo zone `over`, công việc sắp tới hạn. Staff: ca hôm nay, nút lớn "Mở check-in". Attendee: vé của tôi, phiên sắp tới, gợi ý AI. Sponsor: lượt ghé gian hàng, quyền lợi đã/chưa làm. Vendor: hợp đồng, lịch giao gần nhất. Admin: thiết bị online/offline, nhật ký. | Organizer thấy StatCard "Đã check-in"; attendee thấy mã `VTS-DEMO-01` |
| 10 | `events` | Danh sách sự kiện dạng card. Wizard 3 bước tạo sự kiện (thông tin → sức chứa và địa điểm → xác nhận), validate `endAt > startAt`. Trang chi tiết có các tab: Tổng quan · Mốc · Công việc (Kanban 4 cột, chuyển trạng thái bằng menu) · Timeline (Gantt bằng CSS grid theo ngày). | Wizard báo lỗi khi ngày kết thúc trước ngày bắt đầu; tạo xong thì sự kiện mới xuất hiện và tab Công việc hiện EmptyState |
| 11 | `program` | Organizer: lưới agenda (cột là phòng, hàng là giờ), dialog thêm/sửa phiên, banner cảnh báo khi có `findSessionConflicts`. Attendee: danh sách phiên theo ngày/track, nút "Thêm vào lịch", tab "Lịch của tôi", khối "AI gợi ý cho bạn" (có SimulatedBadge). | Thêm phiên trùng phòng/giờ → hiện cảnh báo; attendee thêm phiên → xuất hiện trong "Lịch của tôi" |
| 12 | `attendees` + `tickets` | Organizer: bảng người tham dự (lọc theo segment/trạng thái vé, xem chi tiết trong sheet, nút "Xuất CSV" tải file thật từ dữ liệu, "Nhập CSV" đọc file → preview → thêm vào danh sách, dòng lỗi được báo riêng); quản lý loại vé (giá, quota, thanh tiến độ sold/quota), mã giảm giá, đơn hàng. Attendee: trang mua vé (chọn loại, số lượng, mã giảm giá, "Thanh toán (mô phỏng)") và trang "Vé của tôi" (QR lớn bằng `qrcode.react`, mã vé, trạng thái). | Mua vé với mã `TECH20` → tổng tiền giảm 20%, vé mới hiện trong "Vé của tôi" |
| 13 | `checkin` | Tối ưu cho mobile. Chọn cổng; 3 tab: **Quét QR** (`html5-qrcode`; lỗi quyền hoặc không có camera thì hiện Alert hướng dẫn, các tab khác vẫn dùng được), **Nhập mã**, **Chạm NFC** (mô phỏng: chọn thẻ mẫu → nút "Chạm thẻ" → hiệu ứng). Kết quả là màn hình lớn xanh hoặc đỏ kèm `CHECKIN_REASON_LABEL`, tên khách, loại vé. Có bộ đếm đã check-in/tổng và danh sách 10 lượt gần nhất. | Nhập `VTS-DEMO-01` → xanh; nhập lại → đỏ "Vé đã được check-in"; nhập `abc` → đỏ "Không tìm thấy vé"; mock `Html5Qrcode.start` reject → hiện alert camera, tab Nhập mã vẫn hoạt động |
| 14 | `staff` | Organizer: bảng nhân sự/TNV, lịch ca theo zone (dạng timeline), phân công ca (dialog), cột chấm công (`attendedAt`). Staff: "Ca của tôi", nút "Báo sự cố" (ghi AuditLog). | Phân công ca mới → hiện trong bảng ca |
| 15 | `vendors` | Organizer: danh bạ NCC (rating dạng sao), hợp đồng (giá trị, đã thanh toán, trạng thái), lịch giao hàng. Vendor portal: hợp đồng của mình, cập nhật trạng thái giao (`scheduled → in_transit → delivered → installed`). | Vendor chỉ thấy hợp đồng có `vendorId` của mình; đổi trạng thái giao → badge cập nhật |
| 16 | `sponsors` | Organizer: pipeline Kanban theo `stage`, tổng tiền theo tier, checklist quyền lợi. Sponsor portal: gói của mình, tiến độ quyền lợi, biểu đồ lượt ghé gian hàng theo giờ (`BoothVisit`), nút "Tải báo cáo" (xuất CSV). | Sponsor chỉ thấy dữ liệu của `sponsorId` của mình |
| 17 | `budget` | Bảng hạng mục (dự toán / thực chi / chênh lệch, tô đỏ khi vượt), tổng thu theo nguồn, biểu đồ cột dự toán so với thực chi theo category, StatCard cân đối thu chi, dialog thêm/sửa hạng mục. | Sửa `actual` vượt `planned` → dòng đó có class cảnh báo và số overItems tăng |
| 18 | `feedback` | Attendee: form đánh giá (NPS 0–10 dạng nút, rating 1–5, đánh giá từng phiên đã tham gia, nhận xét). Organizer: NPS gauge, phân bố điểm, bảng nhận xét, khối "AI tóm tắt phản hồi" (positives/negatives/topics). | Gửi form với NPS bị thiếu → báo lỗi; gửi hợp lệ → toast và Organizer thấy tổng số phản hồi tăng 1 |
| 19 | `iot` + `admin` | IoT: sơ đồ mặt bằng (các zone vẽ bằng div định vị theo `x,y,w,h` %, tô màu theo `zoneLoad`), số người và nhiệt độ realtime từ `startIotSimulator`, bảng thiết bị (online/offline/warning), danh sách cảnh báo. Admin: bảng người dùng và role, ma trận phân quyền render từ `PERMISSIONS` (chỉ đọc), nhật ký `AuditLog`. | Fake timer tiến 3000 ms → số người zone thay đổi; zone ≥ 90% hiện badge "Quá tải"; trang phân quyền render đủ 6 hàng role |
| 20 | `analytics` | Organizer/Admin: biểu đồ đăng ký theo ngày, phễu (đăng ký → mua vé → check-in → đánh giá), doanh thu theo loại vé, tỉ lệ check-in theo giờ. "AI dự báo" (đường predicted so với actual), "AI gợi ý phân bổ nhân sự" (`suggestStaffing`), "Trợ lý AI" dạng chat (`ai.chat`, có các câu hỏi mẫu dạng chip). Sponsor: chỉ phần gian hàng của mình. | Gửi "doanh thu" trong chat → câu trả lời chứa số tiền đúng định dạng VND |

### Task 21: Chạy luồng demo + đóng gói prototype

**Files:** Create `smart-event-web/README.md`, `ROOT/tools/screenshots/*.png`

- [ ] **Step 1:** `npm run build && npm run preview`, mở trình duyệt, chạy đủ 6 bước của luồng demo (spec §5.3) với dữ liệu vừa reset. Ghi lại mọi lỗi và sửa từng lỗi (systematic-debugging).
- [ ] **Step 2:** Mở DevTools ở 375 px, kiểm tra Check-in và "Vé của tôi" không bị cuộn ngang.
- [ ] **Step 3:** Chụp màn hình (desktop 1440×900) lưu vào `tools/screenshots/`: `01-login, 02-dashboard-organizer, 03-events-kanban, 04-program, 05-tickets-buy, 06-my-ticket-qr, 07-checkin-ok, 08-checkin-dup, 09-iot-map, 10-budget, 11-sponsor-portal, 12-vendor-portal, 13-feedback-ai, 14-analytics-ai, 15-admin-permissions`.
- [ ] **Step 4:** README gồm: yêu cầu Node ≥ 20, `npm install`, `npm run dev`, tài khoản demo theo role, mã vé demo `VTS-DEMO-01`, cấu trúc thư mục, cách thay mock bằng API Spring Boot (implement `Api` mới trong `src/api/http/`).
- [ ] **Step 5:** `npm run test && npm run typecheck && npm run lint && npm run build` đều xanh, rồi commit `docs(web): README + screenshots`.

## Phần B — Hồ sơ QLDA (`ROOT/tools/office`)

Phần B có thể chạy song song với Phần A. Chỉ Task 26 (báo cáo) và Task 27 (slide) cần ảnh chụp từ Task 21.

### Task 22: Bộ công cụ Office + nguồn nội dung + bộ kiểm tra

**Files:**
- Create: `tools/office/package.json` (`type: module`; deps `pizzip`, `exceljs`, `@mermaid-js/mermaid-cli`; scripts `build:minutes`, `build:xlsx`, `build:diagrams`, `build:report`, `build:slides`, `build`, `check`), `tools/office/lib/{docx,pptx,xlsx,text}.mjs`, `tools/office/content/project.mjs`, `tools/office/check.mjs`, `tools/office/content/project.test.mjs` (dùng `node --test`), `tools/PACKAGING.md`

**Interfaces:**
- `content/project.mjs` export: `PROJECT {name, shortName:'SmartEvent', client, reportDate:'10/12/2026', start:'20/11/2026', end:'26/02/2027'}`, `MEMBERS [{name, role, duties}]` (6 người, đúng spec §3), `PHASES` (bảng Dòng thời gian ở trên), `WBS [{no, phase, task, detail, owner, reviewer, start, reviewAt, end, status, note}]` (khoảng 45 dòng, owner/reviewer là tên thành viên thật, status lấy từ `PHASES`), `BUDGET {lines:[{group, item, unit, qty, unitPrice}], contingencyPct:10}` cùng hàm `budgetTotal()`, `RISKS [{id, group:'truyền thống'|'dự án'|'bất khả kháng', desc, prob:1-5, impact:1-5, response, owner}]` (≥ 12 rủi ro, có rủi ro Tết 2027 và rủi ro thiết bị IoT/NFC), `MODULES` và `ROLES` (đúng 13 và 6 như Global Constraints), `MEETINGS [{no:1, date:'20/11/2026', …}]`.
- `lib/text.mjs`: `extractText(filePath): Promise<string>` cho docx/pptx/xlsx.
- `lib/docx.mjs`: `loadDocx(path) → {zip, xml}`, `listStyles(zip) → {id,name}[]`, `p(text, {style?, bold?, align?})`, `table(rows, {header:true, style?})`, `image(relId, cx, cy)`, `addImage(zip, pngPath) → relId`, `replaceBody(zip, xmlBody)` (giữ lại `w:sectPr` cuối cùng), `save(zip, outPath)`. XML-escape mọi text.
- `check.mjs`: đọc text của 4 file đích trong `ROOT`. Fail (exit 1, in tên file và từ bị bắt) nếu gặp từ cấm trong Global Constraints. Fail nếu thiếu một trong các chuỗi `PROJECT.name`, `formatVnd(budgetTotal())` (ở báo cáo và slide), `'10/12/2026'` (báo cáo), tên đủ 6 thành viên (ở cả 4 file).
- [ ] **Step 1: Tests** (`node --test`): `budgetTotal()` = tổng `qty*unitPrice` × 1,10, làm tròn đến nghìn; mọi ngày trong `WBS` đều nằm trong khoảng [20/11/2026, 26/02/2027]; status của WBS khớp `PHASES` (giai đoạn 6–10 đều là `Kế hoạch`); mỗi thành viên là owner của ≥ 4 dòng WBS; `ROLES.length === 6`, `MODULES.length === 13`.
- [ ] **Step 2:** Chạy `node check.mjs` trên các file gốc → **FAIL** (vì còn "cảng", "Nguyễn Văn A"…). Đây là test đỏ của cả Phần B.
- [ ] **Step 3:** Viết `lib/*` và `content/project.mjs`. Gọi `listStyles` trên báo cáo và biên bản gốc để chọn style ID cho heading, normal và table, rồi ghi vào hằng `STYLES` trong mỗi script build.
- [ ] **Step 4:** `node --test` → PASS. `PACKAGING.md`: zip `ROOT` bỏ qua `docs/ tools/ .git/ **/node_modules/ **/dist/ .DS_Store`, kèm lệnh PowerShell `Compress-Archive` cụ thể.
- [ ] **Step 5:** Commit `chore(tools): office toolkit, single content source, checker`.

### Task 23: Biên bản họp lần 1

**Files:** Create `tools/office/build-minutes.mjs`; Modify `4.Tai_lieu_khac/Group_10_Bien_ban_hop_Lan1.docx`

- [ ] **Step 1:** Giữ nguyên cấu trúc 5 mục và bảng thành phần (sửa thẳng trong XML, giữ định dạng). Cột "Nhiệm vụ chính" lấy từ `MEMBERS.duties` (theo nghiệp vụ sự kiện). Mục 2 giữ nguyên thời gian, hình thức và "4/6 thành viên", thêm dòng "Thành viên tham dự: [cần điền]". Mục 3.1: mục tiêu SmartEvent cùng 13 phân hệ nhóm thành 5 cụm (Kế hoạch & Chương trình · Người tham dự, Vé & Check-in QR/NFC · Nhân sự, NCC & Tài trợ · Ngân sách & Đánh giá · IoT, AI & Phân tích dữ liệu). Mục 3.2: giữ stack, sửa phần QA thành "giả lập dữ liệu check-in QR/NFC và cảm biến IoT". Mục 3.3: phân công giai đoạn 1 theo nghiệp vụ sự kiện (ERD gồm các thực thể ở Task 2). Mục 5 giữ nguyên deadline 27/11/2026.
- [ ] **Step 2:** `node build-minutes.mjs`, sau đó `node check.mjs` → không còn lỗi nào **của file này**.
- [ ] **Step 3:** Mở file trong Word, kiểm tra bằng mắt: font, bảng và heading giống bản gốc. Commit.

### Task 24: Bảng phân công (xlsx)

**Files:** Create `tools/office/build-xlsx.mjs`; Modify `2.San_pham/Nhom_10_Phan_cong.xlsx`

- [ ] **Step 1:** Dùng `exceljs` mở file gốc, giữ hàng tiêu đề và style của sheet 1, xoá các dòng dữ liệu mẫu rồi ghi `WBS`. Dòng nhóm (I, II, …) theo `PHASES` thì in đậm như mẫu. Cột trạng thái dùng `Hoàn thành / Đang làm / Kế hoạch`, có data validation dạng list. Thêm sheet `Tổng hợp` (số đầu việc theo người × trạng thái) và sheet `Gantt` (tô màu ô theo tuần, từ 20/11/2026 đến 26/02/2027).
- [ ] **Step 2:** `node build-xlsx.mjs && node check.mjs` → file này sạch. Mở bằng Excel thấy định dạng ổn. Commit.

### Task 25: Sơ đồ

**Files:** Create `tools/office/diagrams/{usecase,architecture,erd,checkin-sequence,deployment}.mmd`, `tools/office/build-diagrams.mjs` → `tools/office/out/diagrams/*.png` (rộng 1600 px, nền trắng)

- [ ] **Step 1:** Viết 5 sơ đồ:
  - **usecase**: flowchart, 6 actor (theo `ROLES`) nối tới các use case theo ma trận ở Task 3.
  - **architecture**: client (Web SPA, mobile check-in) → API Gateway (`service-front`, REST) → gRPC → các domain service (event, ticketing, checkin, partner, finance, iot, analytics-ai), PostgreSQL, Redis, MQTT broker ← thiết bị IoT/NFC, WebSocket để đẩy dữ liệu realtime.
  - **erd**: `erDiagram` gồm các thực thể và quan hệ ở Task 2.
  - **checkin-sequence**: Staff quét QR → Gateway → checkin-service → validate → ghi CheckIn → publish MQTT/WebSocket → Dashboard.
  - **deployment**: Docker Compose trên VPS hoặc cloud.
- [ ] **Step 2:** `npm run build:diagrams` → có đủ 5 PNG. Nếu puppeteer/Chromium không cài được, phương án dự phòng: render bằng thư viện `mermaid` trong trình duyệt rồi chụp màn hình. Commit.

### Task 26: Báo cáo (docx)

**Files:** Create `tools/office/build-report.mjs`, `tools/office/content/report/{p01..p10}.mjs` (mỗi phần export `(ctx) => xmlBody`); Modify `1.Bao_cao/Nhom_10_Bao_cao.docx`

**Interfaces:** Consumes `lib/docx.mjs`, `content/project.mjs`, PNG từ Task 25 và `tools/screenshots/` từ Task 21.

- [ ] **Step 1:** Giữ trang bìa (thay placeholder bằng `[cần điền]` cho trường, môn, lớp, giảng viên và MSSV; tên dự án và Nhóm 10 thì điền), giữ mục lục dưới dạng field TOC để Word cập nhật (`w:fldSimple TOC`, kèm ghi chú "nhấn F9 để cập nhật"). Nội dung từng phần:
  - **I** Thành viên (bảng `MEMBERS`) · phân công (tóm tắt WBS theo người) · cộng điểm / không tham gia: `[cần điền]` · quá trình họp: 1 buổi online (20/11/2026), buổi kế tiếp dự kiến cuối tuần 28–29/11/2026, ảnh `[chèn ảnh]`.
  - **II** Tên, mục đích, mục tiêu (SMART), phạm vi (13 phân hệ, 6 role; ngoài phạm vi), quy mô, các bên liên quan (khách hàng giả định, đội dự án, NCC thiết bị IoT/NFC, cổng thanh toán, người dùng cuối).
  - **III** Kế hoạch tổng thể (bảng `PHASES`, cột mốc, ảnh Gantt từ sheet hoặc bảng), kế hoạch chi tiết theo người.
  - **IV** Tổng dự toán và chi tiết (bảng `BUDGET.lines`, dự phòng 10%, tổng `formatVnd(budgetTotal())`).
  - **V** Danh sách nhân sự, thông tin và trách nhiệm (ma trận RACI theo giai đoạn).
  - **VI** Khảo sát (đối tượng, phương pháp, kết quả) · Phân tích (use case PNG, đặc tả 6 use case chính) · Thiết kế (kiến trúc, ERD, sequence check-in, ảnh màn hình prototype) · Lập trình (prototype đã xong, backend theo kế hoạch) · Kiểm thử (kịch bản kiểm thử, ≥ 15 test case dạng bảng lấy từ các test bắt buộc ở Task 9–20 và Review Focus) · Cài đặt và triển khai (deployment PNG, kế hoạch) · Đào tạo và chuyển giao (kế hoạch, tài liệu).
  - **VII** Nhật ký thi công (bảng theo ngày từ 20/11 đến 10/12/2026, khớp WBS) · Nhật ký giám sát (PM review, các buổi kiểm tra).
  - **VIII** Ma trận rủi ro (`RISKS` chia 3 nhóm, điểm = xác suất × ảnh hưởng, phương án ứng phó).
  - **IX** Danh mục sản phẩm nộp kèm trạng thái và đường dẫn (link video: `[cần điền]`).
  - **X** Kết quả đạt được tại 10/12/2026 và ý tưởng mở rộng (app mobile, AI thật bằng LLM, nhận diện khuôn mặt, tích hợp thanh toán).
- [ ] **Step 2:** `node build-report.mjs && node check.mjs` → báo cáo sạch.
- [ ] **Step 3:** Mở trong Word, cập nhật mục lục, kiểm tra ảnh không tràn lề và bảng không vỡ. Commit.

### Task 27: Slide (pptx)

**Files:** Create `tools/office/build-slides.mjs`; Modify `3.Slide/Nhom_10_Slide.pptx`

- [ ] **Step 1:** Giữ theme và 10 slide hiện có. Với mỗi slide, thêm text box hoặc bảng nội dung bên dưới tiêu đề (chèn `p:sp` mới, dùng font của theme). Nội dung: 1 tên dự án, Nhóm 10 · 2 sáu thành viên và vai trò · 3 phân công tóm tắt · 4 tổng quan (mục tiêu, 13 phân hệ, 6 role) · 5 timeline 10 giai đoạn · 6 tổng dự toán và cơ cấu chi phí · 7 nhân lực/RACI · 8 kiến trúc (PNG) cùng 2 ảnh prototype · 9 kết quả tại 10/12 · 10 sản phẩm nộp. Chèn thêm sau slide 8: "Demo luồng chính" (6 bước, kèm ảnh check-in) và "Quản lý rủi ro" (top 5).
- [ ] **Step 2:** `node build-slides.mjs && node check.mjs` → **tất cả 4 file sạch, exit 0**.
- [ ] **Step 3:** Mở bằng PowerPoint, chạy trình chiếu và kiểm tra chữ không tràn khung. Commit.

### Task 28: Rà soát cuối

- [ ] **Step 1:** `node tools/office/check.mjs` → exit 0. Trong `smart-event-web` chạy `npm run test && npm run typecheck && npm run lint && npm run build` → xanh.
- [ ] **Step 2:** Đối chiếu bằng tay các con số giữa báo cáo, slide và xlsx: tổng dự toán, ngày bắt đầu/kết thúc, số role và phân hệ, trạng thái giai đoạn.
- [ ] **Step 3:** Liệt kê mọi chỗ `[cần điền]` / `[chèn ảnh]` (file, vị trí) vào `tools/TODO-nhom.md` để nhóm tự điền. Commit.
