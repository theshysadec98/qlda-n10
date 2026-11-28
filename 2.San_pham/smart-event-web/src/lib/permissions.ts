import {
  BarChart3,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  Cpu,
  Handshake,
  LayoutDashboard,
  ListChecks,
  MessageSquareHeart,
  ScanLine,
  ShieldCheck,
  Ticket,
  Truck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/domain'

/** Every module of the app, in sidebar order. */
export const MODULE_KEYS = [
  'dashboard',
  'events',
  'program',
  'attendees',
  'tickets',
  'checkin',
  'staff',
  'vendors',
  'sponsors',
  'budget',
  'feedback',
  'iot',
  'analytics',
  'admin',
] as const
export type ModuleKey = (typeof MODULE_KEYS)[number]

/** `manage` implies `view`. */
export type Action = 'view' | 'manage'

type Grants = Partial<Record<ModuleKey, Action>>

const ORGANIZER_GRANTS = MODULE_KEYS.reduce<Grants>((grants, key) => {
  if (key !== 'admin') grants[key] = 'manage'
  return grants
}, {})

/** Single role -> module permission matrix (sidebar, route guards and report all read this). */
export const PERMISSIONS: Record<Role, Grants> = {
  admin: { dashboard: 'view', events: 'view', iot: 'manage', analytics: 'view', admin: 'manage' },
  organizer: ORGANIZER_GRANTS,
  staff: { dashboard: 'view', program: 'view', checkin: 'manage', staff: 'view', iot: 'view' },
  attendee: { dashboard: 'view', program: 'view', tickets: 'view', feedback: 'manage' },
  sponsor: { dashboard: 'view', sponsors: 'view', analytics: 'view' },
  vendor: { dashboard: 'view', vendors: 'view' },
}

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Quản trị hệ thống',
  organizer: 'Ban tổ chức',
  staff: 'Nhân sự / TNV',
  attendee: 'Người tham dự',
  sponsor: 'Nhà tài trợ',
  vendor: 'Nhà cung cấp',
}

export const MODULE_META: Record<ModuleKey, { label: string; path: string; icon: LucideIcon }> = {
  dashboard: { label: 'Tổng quan', path: '/dashboard', icon: LayoutDashboard },
  events: { label: 'Sự kiện & Kế hoạch', path: '/events', icon: CalendarDays },
  program: { label: 'Chương trình', path: '/program', icon: ClipboardList },
  attendees: { label: 'Người tham dự', path: '/attendees', icon: Users },
  tickets: { label: 'Vé', path: '/tickets', icon: Ticket },
  checkin: { label: 'Check-in', path: '/checkin', icon: ScanLine },
  staff: { label: 'Nhân sự', path: '/staff', icon: ListChecks },
  vendors: { label: 'Nhà cung cấp', path: '/vendors', icon: Truck },
  sponsors: { label: 'Tài trợ', path: '/sponsors', icon: Handshake },
  budget: { label: 'Ngân sách', path: '/budget', icon: CircleDollarSign },
  feedback: { label: 'Đánh giá', path: '/feedback', icon: MessageSquareHeart },
  iot: { label: 'IoT & Thiết bị', path: '/iot', icon: Cpu },
  analytics: { label: 'Phân tích & AI', path: '/analytics', icon: BarChart3 },
  admin: { label: 'Quản trị', path: '/admin', icon: ShieldCheck },
}

/** Whether `role` may perform `action` (default `view`) on `module`. */
export function can(role: Role, module: ModuleKey, action: Action = 'view'): boolean {
  const grant = PERMISSIONS[role][module]
  if (!grant) return false
  return action === 'view' || grant === 'manage'
}

/** Modules the role can at least view, in sidebar order. */
export function modulesFor(role: Role): ModuleKey[] {
  return MODULE_KEYS.filter((key) => can(role, key))
}
