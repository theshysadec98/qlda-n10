import type { AuditLog, Role, User } from '@/domain'
import { PERMISSIONS, type ModuleKey } from '@/lib/permissions'

const PROFILE_LINKS: { key: 'vendorId' | 'sponsorId' | 'staffId' | 'attendeeId'; label: string }[] = [
  { key: 'staffId', label: 'Nhân sự' },
  { key: 'attendeeId', label: 'Người tham dự' },
  { key: 'sponsorId', label: 'Nhà tài trợ' },
  { key: 'vendorId', label: 'Nhà cung cấp' },
]

/** "Nhà cung cấp · ven-01" for a user linked to a profile, `null` otherwise. */
export function linkedProfile(user: User): string | null {
  for (const { key, label } of PROFILE_LINKS) {
    const id = user[key]
    if (id) return `${label} · ${id}`
  }
  return null
}

export type PermissionCell = 'manage' | 'view' | 'none'

/** Grant of `role` on `module` as read from `PERMISSIONS`. */
export function permissionCell(role: Role, module: ModuleKey): PermissionCell {
  return PERMISSIONS[role][module] ?? 'none'
}

export interface AuditRow {
  log: AuditLog
  userName: string
}

/** Audit entries (order kept) with the acting user's name: "Hệ thống" for `system`, the raw id for an unknown user. */
export function auditRows(logs: readonly AuditLog[], users: readonly User[]): AuditRow[] {
  const names = new Map(users.map((u) => [u.id, u.name]))
  return logs.map((log) => ({ log, userName: log.userId === 'system' ? 'Hệ thống' : (names.get(log.userId) ?? log.userId) }))
}
