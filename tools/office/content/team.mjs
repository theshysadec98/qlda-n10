// Thông tin chung của dự án, đội dự án, phạm vi (role, phân hệ), công nghệ và cuộc họp.

export const PROJECT = {
  name: 'Hệ thống Quản lý Sự kiện Thông minh – SmartEvent',
  shortName: 'SmartEvent',
  client: 'Công ty CP Tổ chức Sự kiện Ánh Dương',
  team: 'Nhóm 10',
  course: 'Quản lý dự án phần mềm',
  reportDate: '10/12/2026',
  start: '20/11/2026',
  end: '26/02/2027',
  durationWeeks: 14,
  summary:
    'Nền tảng web giúp doanh nghiệp tổ chức sự kiện quản lý trọn vòng đời một sự kiện: lập kế hoạch, chương trình, ' +
    'bán vé, check-in bằng QR/NFC, điều phối nhân sự, nhà cung cấp, nhà tài trợ, ngân sách và đánh giá sau sự kiện; ' +
    'tích hợp cảm biến IoT để theo dõi mật độ khu vực và AI để dự báo lượng khách, gợi ý phân bổ nhân sự, tóm tắt phản hồi.',
}

export const OBJECTIVES = [
  'Số hoá toàn bộ quy trình tổ chức sự kiện của khách hàng trên một hệ thống duy nhất, thay cho bảng tính và nhóm chat rời rạc.',
  'Rút ngắn thời gian check-in tại cổng xuống dưới 5 giây mỗi khách nhờ vé QR và thẻ NFC; chống dùng lại vé.',
  'Theo dõi realtime số khách đã vào, mật độ từng khu và cảnh báo quá tải từ cảm biến IoT.',
  'Kiểm soát ngân sách theo hạng mục (dự toán, thực chi, thu từ vé và tài trợ), cảnh báo khi vượt dự toán.',
  'Cung cấp cổng thông tin riêng cho nhà tài trợ và nhà cung cấp, giảm trao đổi thủ công.',
  'Ứng dụng AI để dự báo lượng khách, gợi ý điều phối nhân sự và tóm tắt phản hồi sau sự kiện.',
]

export const STAKEHOLDERS = [
  { name: 'Công ty CP Tổ chức Sự kiện Ánh Dương', role: 'Khách hàng (chủ đầu tư): đặt hàng, duyệt yêu cầu, tham gia UAT và nghiệm thu' },
  { name: 'Ban tổ chức sự kiện của khách hàng', role: 'Người dùng chính: lập kế hoạch, vận hành và đánh giá sự kiện' },
  { name: 'Nhân sự / tình nguyện viên', role: 'Vận hành cổng check-in, điều phối khu vực trong ngày sự kiện' },
  { name: 'Người tham dự', role: 'Đăng ký, mua vé, nhận vé QR, xây lịch cá nhân, gửi đánh giá' },
  { name: 'Nhà tài trợ', role: 'Theo dõi quyền lợi tài trợ và lượt ghé gian hàng' },
  { name: 'Nhà cung cấp (âm thanh, ánh sáng, ăn uống, thiết bị)', role: 'Theo dõi hợp đồng, đơn hàng, lịch giao và thanh toán' },
  { name: 'Đội dự án Nhóm 10', role: 'Phân tích, thiết kế, xây dựng, kiểm thử, triển khai và chuyển giao hệ thống' },
  { name: 'Đối tác thiết bị IoT/NFC và dịch vụ cloud', role: 'Cung cấp đầu đọc NFC, cảm biến, hạ tầng máy chủ' },
  { name: 'Nhà cung cấp dịch vụ bên thứ ba (cổng thanh toán, SMS/email, AI API, bản đồ)', role: 'Cung cấp API thanh toán vé, gửi vé và nhắc lịch, dịch vụ AI, bản đồ; ký hợp đồng dịch vụ và hỗ trợ tích hợp' },
]

export const MEMBERS = [
  {
    name: 'Bùi Thị Thanh Bình', short: 'Thanh Bình', role: 'PM',
    duties: 'Quản lý phạm vi, tiến độ, chi phí và rủi ro; phân rã WBS và backlog; làm đầu mối với khách hàng, tổ chức UAT và nghiệm thu; thiết lập không gian quản lý công việc; thư ký cuộc họp; tổng hợp báo cáo dự án.',
  },
  {
    name: 'Nguyễn Xuân Phúc', short: 'Xuân Phúc', role: 'BA & UI/UX Designer',
    duties: 'Khảo sát nghiệp vụ tổ chức sự kiện (Ban tổ chức, nhân sự/TNV, nhà tài trợ, nhà cung cấp); xây dựng use case và đặc tả; thiết kế wireframe, UI kit và prototype giao diện cho 6 role.',
  },
  {
    name: 'Lương Duy Đạt', short: 'Duy Đạt', role: 'Frontend Developer',
    duties: 'Dựng base project frontend; phát triển prototype 13 phân hệ (Tổng quan, Check-in QR/NFC, Vé, IoT…); xây lớp API để chuyển từ dữ liệu mô phỏng sang backend thật; tích hợp API.',
  },
  {
    name: 'Lý Minh Hoàng', short: 'Minh Hoàng', role: 'Tech Lead / Backend Engineer',
    duties: 'Thiết kế kiến trúc hệ thống (modular monolith Spring Boot, REST API, PostgreSQL); quản lý mã nguồn GitHub; dựng base backend và môi trường Docker; chuẩn hoá coding convention; phụ trách xác thực, phân quyền, check-in và tích hợp IoT/NFC; review code.',
    kickoffDuties: 'Thiết kế kiến trúc hệ thống (REST gateway + dịch vụ gRPC, MQTT, WebSocket); quản lý mã nguồn GitHub; dựng base backend và môi trường Docker; chuẩn hoá coding convention; phụ trách check-in realtime và tích hợp IoT/NFC; review code.',
  },
  {
    name: 'Hà Văn Nhân', short: 'Văn Nhân', role: 'Backend & Database Engineer',
    duties: 'Thiết kế cơ sở dữ liệu (ERD) cho Sự kiện, Phiên, Vé, Người tham dự, Check-in, Nhân sự, Nhà cung cấp, Tài trợ, Ngân sách, Thiết bị IoT; migration Flyway; xây dựng API nghiệp vụ; tối ưu truy vấn (projection, chỉ mục, khoá dòng).',
    kickoffDuties: 'Thiết kế cơ sở dữ liệu (ERD) cho Sự kiện, Phiên, Vé, Người tham dự, Check-in, Nhân sự, Nhà cung cấp, Tài trợ, Ngân sách, Thiết bị IoT; xây dựng API nghiệp vụ; tối ưu truy vấn và cache Redis.',
  },
  {
    name: 'Nguyễn Xuân Tiến', short: 'Xuân Tiến', role: 'QA / Tester Engineer',
    duties: 'Lập kế hoạch và kịch bản kiểm thử; viết kịch bản giả lập dữ liệu check-in QR/NFC và cảm biến IoT; viết test tự động API; kiểm thử chức năng, hiệu năng giờ cao điểm (JMeter); chuẩn bị kịch bản và hỗ trợ khách hàng kiểm thử chấp nhận (UAT).',
  },
]

export const ROLES = [
  { key: 'admin', label: 'Quản trị hệ thống', description: 'Quản lý người dùng và phân quyền, quản lý thiết bị IoT/NFC, xem nhật ký hệ thống.' },
  { key: 'organizer', label: 'Ban tổ chức', description: 'Tạo sự kiện, lập kế hoạch và chương trình; quản lý vé, người tham dự, nhân sự, nhà cung cấp, tài trợ, ngân sách; xem phân tích và AI.' },
  { key: 'staff', label: 'Nhân sự / TNV', description: 'Xem ca làm và nhiệm vụ; check-in khách bằng quét QR hoặc chạm NFC (mô phỏng); báo sự cố.' },
  { key: 'attendee', label: 'Người tham dự', description: 'Xem sự kiện, đăng ký, mua vé (thanh toán mô phỏng), nhận vé QR, xây lịch cá nhân, nhận gợi ý phiên từ AI, gửi đánh giá.' },
  { key: 'sponsor', label: 'Nhà tài trợ', description: 'Xem gói tài trợ và quyền lợi, tiến độ thực hiện quyền lợi, lượt ghé gian hàng (QR/IoT), tải báo cáo hiệu quả.' },
  { key: 'vendor', label: 'Nhà cung cấp', description: 'Xem hợp đồng và đơn hàng, lịch giao/lắp đặt, cập nhật trạng thái, theo dõi thanh toán.' },
]

export const MODULES = [
  { key: 'dashboard', label: 'Tổng quan', description: 'KPI theo role: vé bán, check-in realtime, ngân sách, mật độ khu vực, cảnh báo.' },
  { key: 'events', label: 'Sự kiện & Kế hoạch', description: 'Danh sách sự kiện, wizard tạo sự kiện, mốc, bảng công việc Kanban, timeline dạng Gantt.' },
  { key: 'program', label: 'Chương trình', description: 'Agenda theo ngày/phòng, phiên, diễn giả; phát hiện trùng phòng hoặc trùng giờ.' },
  { key: 'attendees', label: 'Người tham dự', description: 'Danh sách, bộ lọc, chi tiết, phân nhóm, nhập/xuất CSV.' },
  { key: 'tickets', label: 'Vé', description: 'Loại vé, giá, hạn mức, mã giảm giá, đơn hàng; vé QR của khách.' },
  { key: 'checkin', label: 'Check-in', description: 'Quét QR bằng camera, nhập mã thủ công, chạm thẻ NFC (mô phỏng); kiểm tra vé hợp lệ/đã dùng/sai sự kiện; bộ đếm realtime.' },
  { key: 'staff', label: 'Nhân sự', description: 'Nhân sự và tình nguyện viên, ca làm, phân công vị trí, chấm công qua check-in.' },
  { key: 'vendors', label: 'Nhà cung cấp', description: 'Danh bạ nhà cung cấp, hợp đồng, đơn hàng, trạng thái giao, đánh giá nhà cung cấp.' },
  { key: 'sponsors', label: 'Tài trợ', description: 'Gói Kim cương/Vàng/Bạc, pipeline tài trợ, quyền lợi và tiến độ thực hiện.' },
  { key: 'budget', label: 'Ngân sách', description: 'Dự toán theo hạng mục, thực chi, thu từ vé và tài trợ, chênh lệch, cảnh báo vượt ngân sách.' },
  { key: 'feedback', label: 'Đánh giá', description: 'Khảo sát sau sự kiện, NPS, đánh giá từng phiên; AI tóm tắt phản hồi.' },
  { key: 'iot', label: 'IoT & Thiết bị', description: 'Bản đồ khu vực với mật độ người, nhiệt độ, trạng thái cổng NFC; cập nhật vài giây một lần (mô phỏng); cảnh báo quá tải.' },
  { key: 'analytics', label: 'Phân tích & AI', description: 'Biểu đồ đăng ký, tỉ lệ check-in, doanh thu; AI dự báo lượng khách, gợi ý phân bổ nhân sự, trợ lý hỏi đáp (mô phỏng).' },
]

/** 13 phân hệ nhóm thành 5 cụm (dùng cho biên bản họp, báo cáo, slide). `modules` là key trong MODULES. */
export const MODULE_CLUSTERS = [
  { label: 'Kế hoạch & Chương trình', modules: ['dashboard', 'events', 'program'] },
  { label: 'Người tham dự, Vé & Check-in QR/NFC', modules: ['attendees', 'tickets', 'checkin'], note: 'đăng ký, bán vé, phát vé QR và soát vé tại cổng' },
  { label: 'Nhân sự, NCC & Tài trợ', modules: ['staff', 'vendors', 'sponsors'] },
  { label: 'Ngân sách & Đánh giá', modules: ['budget', 'feedback'] },
  { label: 'IoT, AI & Phân tích dữ liệu', modules: ['iot', 'analytics'] },
]

/** Phân hệ thứ 14, không tính vào 13 phân hệ nghiệp vụ. */
export const ADMIN_MODULE = { key: 'admin', label: 'Quản trị', description: 'Người dùng, ma trận phân quyền theo role, nhật ký hệ thống.' }

/**
 * Công nghệ đã dùng thực tế (as-built) tại ngày báo cáo — báo cáo và slide dùng bảng này.
 * short / chip: nhãn ngắn của lớp và công nghệ chính, dùng cho chip trên slide.
 */
export const TECH_STACK = [
  { layer: 'Backend', short: 'Backend', chip: 'Spring Boot · REST', tech: 'Java 21, Spring Boot 3.4 dạng modular monolith: REST API /api/v1, Spring Security + JWT, Spring Data JPA, OpenAPI (Swagger UI)' },
  { layer: 'Frontend', short: 'Frontend', chip: 'React · TypeScript', tech: 'React + Vite + TypeScript strict, Tailwind CSS, shadcn/ui, TanStack Query, Recharts; lớp API hai chế độ: mock (trong trình duyệt) và http (gọi backend)' },
  { layer: 'Cơ sở dữ liệu', short: 'Dữ liệu', chip: 'PostgreSQL · Flyway', tech: 'PostgreSQL 16, migration Flyway; dữ liệu mẫu dùng chung với frontend' },
  { layer: 'IoT & check-in', short: 'IoT & check-in', chip: 'QR · NFC/IoT mô phỏng', tech: 'Quét QR bằng camera điện thoại (thật); chạm NFC và cảm biến IoT là mô phỏng, số đo gửi vào API qua REST; thiết bị thật nối qua gateway MQTT ở giai đoạn tích hợp' },
  { layer: 'AI', short: 'AI', chip: 'AI mô phỏng theo quy tắc', tech: 'AI mô phỏng theo quy tắc chạy ở backend: dự báo lượng khách, gợi ý phiên, gợi ý phân bổ nhân sự, tóm tắt phản hồi, trợ lý hỏi đáp; dịch vụ AI thật qua lớp adapter ở giai đoạn tích hợp' },
  { layer: 'Kiểm thử & giả lập dữ liệu', short: 'Kiểm thử', chip: 'JUnit · Vitest · Playwright', tech: 'JUnit 5, Mockito; integration test trên PostgreSQL thật do Docker tự khởi động khi chạy test; Vitest, Testing Library, Playwright; contract test chạy cùng kịch bản trên mock và API thật; JMeter cho kiểm thử tải ở giai đoạn 7' },
  { layer: 'DevOps & quản lý mã nguồn', short: 'DevOps', chip: 'Docker · Maven · Git', tech: 'GitHub, Docker Compose (PostgreSQL), Maven Wrapper, Spotless; GitHub Actions khi triển khai' },
]

/** Công nghệ chốt tại buổi họp khởi động 20/11/2026 (ghi trong biên bản họp lần 1, giữ nguyên như đã họp). */
export const KICKOFF_TECH_STACK = [
  { layer: 'Backend', short: 'Backend', chip: 'Spring Boot · gRPC', tech: 'Java Spring Boot (Modular Monolith, tách dần thành dịch vụ); REST API cho client qua API Gateway, gRPC giữa các dịch vụ; WebSocket/MQTT cho dữ liệu realtime' },
  { layer: 'Frontend', short: 'Frontend', chip: 'React · TypeScript', tech: 'ReactJS / Next.js + TailwindCSS (prototype: React + Vite + TypeScript, shadcn/ui, TanStack Query, Recharts)' },
  { layer: 'Cơ sở dữ liệu & cache', short: 'Dữ liệu', chip: 'PostgreSQL · Redis', tech: 'PostgreSQL, Redis' },
  { layer: 'IoT & check-in', short: 'IoT & check-in', chip: 'MQTT · NFC · QR', tech: 'MQTT broker (Eclipse Mosquitto), đầu đọc NFC, cảm biến đếm người, beacon BLE; QR bằng camera điện thoại' },
  { layer: 'AI', short: 'AI', chip: 'Dịch vụ AI qua API', tech: 'Dịch vụ AI qua API: dự báo lượng khách, gợi ý phân bổ nhân sự, tóm tắt phản hồi, trợ lý hỏi đáp' },
  { layer: 'Kiểm thử & giả lập dữ liệu', short: 'Kiểm thử', chip: 'Vitest · JMeter', tech: 'Vitest, Playwright, Postman, JMeter; script Node.js giả lập luồng check-in QR/NFC và dữ liệu cảm biến IoT' },
  { layer: 'DevOps & quản lý mã nguồn', short: 'DevOps', chip: 'Docker · CI/CD', tech: 'GitHub, GitHub Actions, Docker, Docker Compose' },
]

export const DEMO = {
  eventName: 'Vietnam Tech Summit 2026',
  venue: 'Trung tâm Hội nghị Quốc gia, Hà Nội',
  ticketCode: 'VTS-DEMO-01',
  ticketOwner: 'Lê Hoàng Anh',
  discountCode: 'TECH20',
  discountPct: 20,
  pastEvent: 'Lễ hội Âm nhạc Mùa Thu 2026',
  /** Bản rút gọn của steps (cùng thứ tự) cho slide thuyết trình. */
  shortSteps: [
    'Ban tổ chức tạo sự kiện, loại vé, chương trình, ngân sách',
    'Người tham dự mua vé, nhận vé QR, xây lịch cá nhân',
    'Nhân sự check-in: QR hợp lệ, quét lại bị chặn, chạm NFC',
    'Tổng quan, bản đồ IoT cập nhật mỗi 3 giây, cảnh báo quá tải',
    'Nhà tài trợ và nhà cung cấp theo dõi trên cổng riêng',
    'Đánh giá sau sự kiện: NPS, AI tóm tắt, thu chi cuối cùng',
  ],
  steps: [
    'Ban tổ chức tạo sự kiện "Vietnam Tech Summit 2026", thêm loại vé, chương trình, ngân sách.',
    'Người tham dự đăng ký, mua vé, nhận vé QR, thêm phiên vào lịch cá nhân theo gợi ý AI.',
    'Nhân sự mở màn Check-in, quét QR: hệ thống báo hợp lệ; quét lại báo "đã check-in"; thử chạm NFC mô phỏng.',
    'Tổng quan và IoT của Ban tổ chức cập nhật mỗi 3 giây số check-in, mật độ khu; cảnh báo quá tải, AI gợi ý điều thêm nhân sự.',
    'Nhà tài trợ xem lượt ghé gian hàng; nhà cung cấp cập nhật trạng thái giao hàng.',
    'Người tham dự gửi đánh giá; Ban tổ chức xem NPS, bản AI tóm tắt và thu chi cuối cùng của ngân sách.',
  ],
}

export const MEETINGS = [
  {
    no: 1,
    date: '20/11/2026',
    weekday: 'Thứ Sáu',
    time: '22h00 – 23h30',
    form: 'Họp trực tuyến qua Google Meet',
    attendance: '4/6',
    participants: '[cần điền]',
    secretary: 'Bùi Thị Thanh Bình',
    agenda: [
      'Thống nhất mục tiêu, phạm vi dự án SmartEvent: 6 role, 13 phân hệ nghiệp vụ và phân hệ Quản trị.',
      'Chốt công nghệ sử dụng (tech stack) và cách tổ chức mã nguồn.',
      'Phân công nhiệm vụ giai đoạn 1 (tuần 1, hạn 18h00 ngày 27/11/2026).',
    ],
    assignments: [
      { member: 'Bùi Thị Thanh Bình', task: 'Hoàn thiện tài liệu tổng quan dự án và kế hoạch tổng thể, phân rã WBS/backlog và tạo không gian quản lý công việc (Trello/Jira/Notion).' },
      { member: 'Lý Minh Hoàng', task: 'Khởi tạo repository GitHub, dựng base project backend, thiết lập Docker Compose (PostgreSQL, Redis, MQTT broker) và chuẩn hoá coding convention.' },
      { member: 'Hà Văn Nhân', task: 'Thiết kế ERD bản đầu cho các thực thể chính: Sự kiện, Phiên, Vé, Người tham dự, Check-in, Nhân sự, Nhà cung cấp, Tài trợ, Ngân sách, Thiết bị IoT.' },
      { member: 'Nguyễn Xuân Phúc', task: 'Lập kế hoạch khảo sát, chốt luồng nghiệp vụ chính với Ban tổ chức và phác thảo wireframe các màn hình chính (Tổng quan, Check-in, Vé, IoT).' },
      { member: 'Lương Duy Đạt', task: 'Khởi tạo base project frontend, cấu hình routing, thư viện UI, chuẩn bị dựng giao diện theo prototype.' },
      { member: 'Nguyễn Xuân Tiến', task: 'Nghiên cứu luồng dữ liệu đầu vào cho check-in QR/NFC và cảm biến IoT; viết kịch bản giả lập dữ liệu check-in và mật độ khu vực.' },
    ],
    conclusions: [
      'Các thành viên tham dự thống nhất bảng phân công vai trò, phạm vi chức năng và công việc giai đoạn 1; thành viên vắng mặt được thông báo qua nhóm chat và xác nhận [cần điền].',
      'Hạn hoàn thành công việc giai đoạn 1: trước 18h00 ngày 27/11/2026 để chuẩn bị cho buổi họp rà soát (review) lần 2.',
      'Cuộc họp kết thúc lúc 23h30 cùng ngày.',
    ],
    phase1Deadline: '18h00 ngày 27/11/2026',
  },
  // Lần 2 và 3: giờ họp, hình thức, người dự do nhóm bổ sung; phần rà soát/việc cần làm nằm trong biên bản (content/weekly.mjs).
  {
    no: 2,
    date: '29/11/2026',
    weekday: 'Chủ Nhật',
    start: '29/11/2026',
    end: '29/11/2026',
    purpose: 'Rà soát kết quả giai đoạn 1 và phân công tuần 2',
    time: '20h00 – 21h30',
    form: 'Họp trực tuyến qua Google Meet',
    attendance: '6/6',
    participants: 'Đủ 6 thành viên',
    agenda: [
      'Rà soát kết quả giai đoạn 1 (khởi động, kế hoạch, mã nguồn, ERD bản đầu) và khảo sát yêu cầu.',
      'Phân công giai đoạn phân tích và thiết kế cho tuần 2 (30/11 – 05/12/2026).',
    ],
    minutes: 'Biên bản họp lần 2 (nộp kèm)',
  },
  {
    no: 3,
    date: '05/12/2026',
    weekday: 'Thứ Bảy',
    start: '05/12/2026',
    end: '05/12/2026',
    purpose: 'Rà soát kết quả tuần 2 và phân công tuần 3 (chuẩn bị báo cáo giữa kỳ)',
    time: '20h00 – 21h30',
    form: 'Họp trực tuyến qua Google Meet',
    attendance: '6/6',
    participants: 'Đủ 6 thành viên',
    agenda: [
      'Rà soát kết quả tuần 2: use case, đặc tả, kiến trúc, ERD, wireframe, prototype nền.',
      'Phân công tuần 3 (06/12 – 10/12/2026) để kịp báo cáo giữa kỳ.',
    ],
    minutes: 'Biên bản họp lần 3 (nộp kèm)',
  },
]

/** Các buổi họp sau lần 3 (đến ngày báo cáo): không có; từ giai đoạn 6 nhóm chuyển sang họp tuần cố định. */
export const LATER_MEETINGS = 'chưa có buổi nào thêm đến ngày báo cáo; từ giai đoạn 6 nhóm chuyển sang họp tuần cố định (mục 5.4)'

/**
 * Số liệu frontend dùng trong hồ sơ, ghi dạng "hơn N" để không lệch khi thêm test.
 * Làm mới: `cd 2.San_pham/smart-event-web && npm run test` (25/11/2026: 60 file, 465 test) rồi làm tròn xuống;
 * project.test.mjs đếm lại các file *.test.ts(x) và số lời gọi it()/test() để bảo đảm số ghi ở đây không vượt thực tế.
 */
export const PROTOTYPE = {
  path: '2.San_pham/smart-event-web',
  testFilesAtLeast: 55,
  testsAtLeast: 440,
  screenshots: 17,
  /** Contract test: số kịch bản × 2 đích (mock và API thật), src/api/contract/contract.test.ts. */
  contractScenarios: 5,
  contractTargets: 2,
}

/**
 * Số liệu backend (2.San_pham/smart-event-api) dùng trong hồ sơ.
 * Làm mới: trong smart-event-api chạy `./mvnw -B verify` (cần JDK 21 và Docker) rồi cộng `Tests run` của Surefire (unit)
 * và Failsafe (integration); 25/11/2026: 293 unit test, 343 integration test, BUILD SUCCESS. Ghi "hơn N" (làm tròn xuống).
 * project.test.mjs đếm lại endpoint (@Get/Post/Put/Patch/DeleteMapping), số lớp *Test / *IT, migration Flyway, phân hệ
 * (package) và, nếu có target/surefire-reports + failsafe-reports, cộng số test thật để bảo đảm số ở đây không vượt thực tế.
 */
export const BACKEND = {
  path: '2.San_pham/smart-event-api',
  stack: 'Spring Boot 3.4 (Java 21)',
  endpoints: 69,
  /** Package nghiệp vụ dưới vn.nhom10.smartevent (không tính common). */
  modules: 14,
  migrations: 7,
  unitTestClasses: 48,
  itTestClasses: 27,
  unitTestsAtLeast: 290,
  itTestsAtLeast: 340,
  /** Ngày commit đầu tiên của backend trên nhánh feat/smart-event (git log) = base project backend, WBS 1.3. */
  firstCommit: '23/11/2026',
  /** Từ ngày này mã các phân hệ backend được làm thử song song với thiết kế (commit 25/11/2026), hoàn thiện sau khi thiết kế được duyệt. */
  prototypeFrom: '25/11/2026',
}

/** Ngưỡng mục tiêu dùng trong mục tiêu SMART, đặc tả và kiểm thử (khớp OBJECTIVES, WBS 7.4 và prototype). */
export const KPI = {
  checkinSeconds: 5, // thời gian check-in tối đa mỗi khách (OBJECTIVES)
  busyPct: 70, // mật độ khu từ mức này là "Đông" (src/lib/domain/iot.ts)
  overloadPct: 90, // mật độ khu từ mức này là "Quá tải"
  uatGuests: 200, // quy mô sự kiện mẫu khi UAT (WBS 7.4)
}
