import type { AuditLog, User } from '@/domain'
import { auditRows, linkedProfile, permissionCell } from './lib'

const user = (over: Partial<User>): User => ({ id: 'u', name: 'A', email: 'a@b.vn', role: 'organizer', ...over })
const log = (id: string, userId: string): AuditLog => ({ id, userId, action: 'x', target: 't', at: '2026-11-23T08:00:00Z' })

describe('linkedProfile', () => {
  it('names the linked profile kind and id, or null when there is none', () => {
    expect(linkedProfile(user({ role: 'vendor', vendorId: 'ven-01' }))).toBe('Nhà cung cấp · ven-01')
    expect(linkedProfile(user({ role: 'staff', staffId: 'st-1' }))).toBe('Nhân sự · st-1')
    expect(linkedProfile(user({ role: 'attendee', attendeeId: 'at-1' }))).toBe('Người tham dự · at-1')
    expect(linkedProfile(user({ role: 'sponsor', sponsorId: 'spn-1' }))).toBe('Nhà tài trợ · spn-1')
    expect(linkedProfile(user({}))).toBeNull()
  })
})

describe('permissionCell', () => {
  it('reads the grant from the permission matrix', () => {
    expect(permissionCell('admin', 'admin')).toBe('manage')
    expect(permissionCell('staff', 'iot')).toBe('view')
    expect(permissionCell('vendor', 'budget')).toBe('none')
  })
})

describe('auditRows', () => {
  it('resolves user names, "Hệ thống" for system entries and the raw id for unknown users, keeping order', () => {
    const rows = auditRows([log('1', 'u-a'), log('2', 'system'), log('3', 'u-gone')], [user({ id: 'u-a', name: 'An' })])
    expect(rows.map((r) => [r.log.id, r.userName])).toEqual([['1', 'An'], ['2', 'Hệ thống'], ['3', 'u-gone']])
  })
})
