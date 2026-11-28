import { format } from 'date-fns'
import { emptyDb, type AuditLog, type Db, type User } from '@/domain'
import { createRng } from '../rng'
import { buildBudget } from './budget'
import { buildCommerce } from './commerce'
import { createCtx, iso, pad, type Builder, type SeedCtx } from './ctx'
import { buildEvents } from './events'
import { buildFeedback } from './feedback'
import { buildIot } from './iot'
import { DEMO } from './names'
import { buildPartners } from './partners'
import { buildPeople } from './people'
import { buildProgram } from './program'

const SEED = 20261123

function buildUsers(): User[] {
  return [
    { id: 'u-admin', name: 'Trần Quốc Bảo', email: 'admin@smartevent.vn', role: 'admin' },
    { id: 'u-organizer', name: 'Nguyễn Thu Hà', email: 'ha.nguyen@smartevent.vn', role: 'organizer' },
    { id: 'u-staff', name: DEMO.staffName, email: 'khoi.pham@smartevent.vn', role: 'staff', staffId: DEMO.staffId },
    { id: 'u-attendee', name: DEMO.attendeeName, email: 'hoanganh.le@example.vn', role: 'attendee', attendeeId: DEMO.attendeeId },
    { id: 'u-sponsor', name: DEMO.sponsorContact, email: 'huy.dang@technova.example.vn', role: 'sponsor', sponsorId: DEMO.sponsorId },
    { id: 'u-vendor', name: DEMO.vendorContact, email: 'tung.vu@sonicstage.example.vn', role: 'vendor', vendorId: DEMO.vendorId },
  ]
}

/** [user id, action, target] */
const AUDIT: [string, string, string][] = [
  ['u-admin', 'Đăng nhập hệ thống', 'auth'],
  ['u-admin', 'Phân quyền người dùng', 'u-organizer'],
  ['u-organizer', 'Cập nhật chương trình', 'e1'],
  ['u-organizer', 'Duyệt hợp đồng nhà cung cấp', 'c-e1-01'],
  ['u-organizer', 'Điều chỉnh ngân sách', 'bi-e1-05'],
  ['u-organizer', 'Tạo mã giảm giá TECH20', 'dc-e1-1'],
  ['u-staff', 'Check-in thủ công', 'tk-e1-010'],
  ['u-staff', 'Chấm công ca sáng', 'sh-e1-01-1'],
  ['u-sponsor', 'Tải danh sách khách ghé gian hàng', 'spn-01'],
  ['u-vendor', 'Cập nhật trạng thái giao hàng', 'dl-e1-01-1'],
  ['u-attendee', 'Thêm phiên vào lịch cá nhân', 'ses-e1-07'],
  ['u-admin', 'Xuất báo cáo tổng hợp', 'e3'],
]

/**
 * Deterministic demo database. Time anchors are relative to `now`:
 * e1 runs today and tomorrow, e2 starts in 45 days, e3 ended 30 days ago.
 */
export function buildSeed(now: Date = new Date()): Db {
  const db = emptyDb()
  db.seededOn = format(now, 'yyyy-MM-dd')
  const ctx: SeedCtx = createCtx(now, db)
  const rng = createRng(SEED)
  // Order matters: each builder reads collections produced by earlier ones.
  const builders: Builder[] = [buildProgram, buildIot, buildPeople, buildEvents, buildCommerce, buildPartners, buildBudget, buildFeedback]
  for (const build of builders) Object.assign(db, build(rng, ctx))
  db.users = buildUsers()
  db.auditLogs = AUDIT.map(([userId, action, target], i): AuditLog => ({
    id: `al-${pad(i + 1, 2)}`, userId, action, target, at: iso(ctx.minutesAgo(15 + i * 37)),
  }))
  return db
}
