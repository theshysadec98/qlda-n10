import type { Event, Milestone, PlanTask, Priority, TaskStatus } from '@/domain'
import { eventRows, iso, pad, type Builder, type SeedCtx } from './ctx'

function makeEvents(ctx: SeedCtx): Event[] {
  return [
    {
      id: 'e1', name: 'Vietnam Tech Summit 2026', slug: 'vietnam-tech-summit-2026',
      venue: 'Trung tâm Hội nghị Quốc gia, Hà Nội', startAt: iso(ctx.at(0, 8)), endAt: iso(ctx.at(1, 18)),
      status: 'ongoing', capacity: 1500,
    },
    {
      id: 'e2', name: 'Hội chợ Khởi nghiệp Xanh 2027', slug: 'hoi-cho-khoi-nghiep-xanh-2027',
      venue: 'Công viên Sáng tạo Xanh, TP. Hồ Chí Minh', startAt: iso(ctx.at(45, 8)), endAt: iso(ctx.at(46, 17)),
      status: 'published', capacity: 800,
    },
    {
      id: 'e3', name: 'Lễ hội Âm nhạc Mùa Thu 2026', slug: 'le-hoi-am-nhac-mua-thu-2026',
      venue: 'Quảng trường Mùa Thu, Hà Nội', startAt: iso(ctx.at(-31, 16)), endAt: iso(ctx.at(-30, 22)),
      status: 'ended', capacity: 5000,
    },
  ]
}

/** [title, dayOffset relative to event start (negative = before), done] */
type MilestoneRow = [string, number, boolean]
const MILESTONES: Record<string, MilestoneRow[]> = {
  e1: [
    ['Chốt địa điểm và hợp đồng thuê hội trường', -120, true],
    ['Công bố chương trình và diễn giả', -60, true],
    ['Mở bán vé Early Bird', -90, true],
    ['Hoàn tất thiết bị âm thanh, ánh sáng', -3, true],
    ['Tổng duyệt tại hội trường', -1, true],
    ['Khai mạc sự kiện', 0, false],
  ],
  e2: [
    ['Chốt danh sách startup tham gia', -30, true],
    ['Ký hợp đồng địa điểm', -40, true],
    ['Mở bán vé Early Bird', -35, true],
    ['Chốt nhà tài trợ', -14, false],
    ['Tổng duyệt', -1, false],
  ],
  e3: [
    ['Chốt đội hình nghệ sĩ', -90, true],
    ['Mở bán vé', -75, true],
    ['Tổng duyệt sân khấu', -1, true],
    ['Quyết toán và báo cáo sau sự kiện', 14, true],
  ],
}

/** [title, startDay, dueDay, status, priority] relative to event start. */
type TaskRow = [string, number, number, TaskStatus, Priority]
const TASKS: Record<string, TaskRow[]> = {
  e1: [
    ['Thiết kế bộ nhận diện và backdrop', -100, -60, 'done', 'high'],
    ['Liên hệ và xác nhận 15 diễn giả', -90, -45, 'done', 'high'],
    ['Đặt hàng vòng đeo NFC', -50, -20, 'done', 'medium'],
    ['Tuyển và đào tạo tình nguyện viên', -45, -5, 'done', 'medium'],
    ['Lắp đặt hệ thống wifi và cảm biến IoT', -10, -1, 'done', 'high'],
    ['Kiểm tra quy trình check-in tại cổng', -5, 0, 'review', 'high'],
    ['Chuẩn bị tài liệu cho nhà tài trợ', -20, 0, 'doing', 'medium'],
    ['Điều phối phòng breakout ngày 2', -3, 1, 'doing', 'medium'],
    ['Tổng hợp phản hồi và báo cáo ngày 1', 0, 2, 'todo', 'low'],
    ['Quyết toán với nhà cung cấp', 1, 14, 'todo', 'medium'],
  ],
  e2: [
    ['Lập danh sách startup mời tham gia', -40, -20, 'done', 'high'],
    ['Thiết kế sơ đồ gian hàng', -30, -10, 'doing', 'medium'],
    ['Làm việc với đơn vị tài trợ', -25, -5, 'doing', 'high'],
    ['Lên kế hoạch truyền thông', -20, -3, 'todo', 'medium'],
  ],
  e3: [
    ['Dàn dựng sân khấu chính', -10, -1, 'done', 'high'],
    ['Điều phối khu ăn uống', -5, 0, 'done', 'medium'],
    ['Thanh toán nghệ sĩ và nhà cung cấp', 0, 14, 'done', 'medium'],
  ],
}

/** Events, milestones and plan tasks; e1 tasks are assigned to e1 staff. */
export const buildEvents: Builder = (_rng, ctx) => {
  const events = makeEvents(ctx)
  const milestones: Milestone[] = []
  const planTasks: PlanTask[] = []
  for (const event of events) {
    const start = Date.parse(event.startAt)
    const dayMs = 86_400_000
    ;(MILESTONES[event.id] ?? []).forEach(([title, day, done], i) => {
      // Opening day is done once the event is ongoing.
      const opened = event.status === 'ongoing' && day === 0
      milestones.push({ id: `ms-${event.id}-${pad(i + 1, 2)}`, eventId: event.id, title, dueAt: iso(new Date(start + day * dayMs)), done: done || opened })
    })
    const staff = eventRows(ctx.db.staff, event.id)
    ;(TASKS[event.id] ?? []).forEach(([title, from, due, status, priority], i) => {
      const assignee = staff[(i * 3) % Math.max(staff.length, 1)]
      planTasks.push({
        id: `pt-${event.id}-${pad(i + 1, 2)}`, eventId: event.id, title, status, priority,
        startAt: iso(new Date(start + from * dayMs)), dueAt: iso(new Date(start + due * dayMs)),
        ...(assignee ? { assigneeStaffId: assignee.id } : {}),
      })
    })
  }
  return { events, milestones, planTasks }
}
