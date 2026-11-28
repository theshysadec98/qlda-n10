import { describe, expect, it } from 'vitest'
import { ROLES } from '@/domain'
import { can, modulesFor } from './permissions'

describe('permissions', () => {
  it('denies modules a role has no entry for', () => {
    expect(can('vendor', 'budget')).toBe(false)
    expect(can('attendee', 'checkin')).toBe(false)
  })

  it('manage grants manage and view', () => {
    expect(can('organizer', 'budget', 'manage')).toBe(true)
    expect(can('staff', 'checkin', 'manage')).toBe(true)
    expect(can('staff', 'checkin', 'view')).toBe(true)
  })

  it('view does not grant manage', () => {
    expect(can('staff', 'program', 'view')).toBe(true)
    expect(can('staff', 'program', 'manage')).toBe(false)
  })

  it('lists modules in sidebar order', () => {
    expect(modulesFor('sponsor')).toEqual(['dashboard', 'sponsors', 'analytics'])
    expect(modulesFor('organizer')).not.toContain('admin')
    expect(modulesFor('organizer')).toHaveLength(13)
  })

  it('pins the module list of admin, attendee and vendor', () => {
    expect(modulesFor('admin')).toEqual(['dashboard', 'events', 'iot', 'analytics', 'admin'])
    expect(modulesFor('attendee')).toEqual(['dashboard', 'program', 'tickets', 'feedback'])
    expect(modulesFor('vendor')).toEqual(['dashboard', 'vendors'])
  })

  it('gives every role the dashboard', () => {
    for (const role of ROLES) expect(can(role, 'dashboard')).toBe(true)
  })
})
