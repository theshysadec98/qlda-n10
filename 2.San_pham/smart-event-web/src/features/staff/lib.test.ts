import { describe, expect, it } from 'vitest'
import type { Shift, Staff } from '@/domain'
import {
  assignShiftLanes, attendanceLabel, attendanceRate, barLayout, filterByPosition, incidentFormSchema, overlappingShifts,
  shiftDays, shiftFormSchema, shiftsOfStaff, shiftStatus, shiftsOnDay, sortMyShifts, staffRows, timelineWindow, toShiftInput,
} from './lib'

const at = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00`).toISOString()
const D1 = '2030-03-04'
const D2 = '2030-03-05'
const shift = (id: string, day: string, from: string, to: string, extra: Partial<Shift> = {}): Shift => ({
  id, staffId: 's1', zoneId: 'z1', startAt: at(day, from), endAt: at(day, to), ...extra,
})
const now = new Date(`${D1}T10:00:00`)
const person = (id: string, position: Staff['position'], isVolunteer: boolean): Staff => ({
  id, eventId: 'e1', fullName: id.toUpperCase(), phone: '0900000000', position, isVolunteer,
})

describe('shiftStatus / attendanceLabel', () => {
  it('classifies a shift against now', () => {
    expect(shiftStatus(shift('a', D1, '13:00', '17:00'), now)).toBe('upcoming')
    expect(shiftStatus(shift('a', D1, '09:00', '12:00'), now)).toBe('ongoing')
    expect(shiftStatus(shift('a', D1, '08:00', '09:30'), now)).toBe('absent')
    expect(shiftStatus(shift('a', D1, '08:00', '09:30', { attendedAt: at(D1, '08:05') }), now)).toBe('done')
    expect(shiftStatus(shift('a', D1, '09:00', '12:00', { attendedAt: at(D1, '09:02') }), now)).toBe('ongoing')
  })
  it('labels attendance as the time, Vắng for a missed past shift, or a dash', () => {
    expect(attendanceLabel(shift('a', D1, '08:00', '09:30', { attendedAt: at(D1, '08:05') }), now)).toBe('08:05')
    expect(attendanceLabel(shift('a', D1, '08:00', '09:30'), now)).toBe('Vắng')
    expect(attendanceLabel(shift('a', D1, '13:00', '17:00'), now)).toBe('—')
    expect(attendanceLabel(shift('a', D1, '09:00', '12:00'), now)).toBe('—')
  })
})

describe('attendanceRate / staffRows', () => {
  it('is attended past shifts over past shifts, null when none are past', () => {
    expect(attendanceRate([], now)).toBeNull()
    expect(attendanceRate([shift('a', D1, '13:00', '17:00')], now)).toBeNull()
    const past = [shift('a', D1, '06:00', '08:00', { attendedAt: at(D1, '06:01') }), shift('b', D1, '08:00', '09:30')]
    expect(attendanceRate([...past, shift('c', D1, '13:00', '17:00')], now)).toBe(0.5)
  })
  it('builds a row per staff member with shift count and rate, ignoring other staff shifts', () => {
    const staff = [person('s1', 'usher', false), person('s2', 'tech', true)]
    const rows = staffRows(
      staff,
      [shift('a', D1, '06:00', '08:00', { attendedAt: at(D1, '06:00') }), { ...shift('b', D1, '06:00', '08:00'), staffId: 's2' }],
      now,
    )
    expect(rows.map((r) => [r.staff.id, r.shiftCount, r.rate])).toEqual([['s1', 1, 1], ['s2', 1, 0]])
  })
  it('keeps only shifts of the given staff', () => {
    const shifts = [shift('a', D1, '06:00', '08:00'), { ...shift('b', D1, '06:00', '08:00'), staffId: 'other' }]
    expect(shiftsOfStaff(shifts, [person('s1', 'usher', false)]).map((s) => s.id)).toEqual(['a'])
  })
  it('filters by position, null keeps all', () => {
    const rows = staffRows([person('s1', 'usher', false), person('s2', 'tech', true)], [], now)
    expect(filterByPosition(rows, null)).toHaveLength(2)
    expect(filterByPosition(rows, 'tech').map((r) => r.staff.id)).toEqual(['s2'])
  })
})

describe('timeline', () => {
  it('lists days ascending and shifts of a day by start', () => {
    const shifts = [shift('b', D2, '08:00', '12:00'), shift('c', D1, '13:00', '15:00'), shift('a', D1, '08:00', '12:00')]
    expect(shiftDays(shifts)).toEqual([D1, D2])
    expect(shiftsOnDay(shifts, D1).map((s) => s.id)).toEqual(['a', 'c'])
  })
  it('windows the day to whole hours around the shifts, null when empty', () => {
    expect(timelineWindow([])).toBeNull()
    const w = timelineWindow([shift('a', D1, '08:30', '12:00'), shift('b', D1, '13:00', '16:15')])
    expect(w).toMatchObject({ startMinute: 8 * 60, endMinute: 17 * 60 })
    expect(w?.ticks[0]).toEqual({ label: '08:00', left: 0 })
    expect(w?.ticks).toHaveLength(9)
    expect(w?.ticks.at(-1)?.left).toBeCloseTo((8 / 9) * 100)
  })
  it('positions a bar as percentages of the window', () => {
    const w = timelineWindow([shift('a', D1, '08:00', '12:00')])!
    expect(barLayout(shift('x', D1, '08:00', '10:00'), w)).toEqual({ left: 0, width: 50 })
    expect(barLayout(shift('x', D1, '10:00', '11:00'), w)).toEqual({ left: 50, width: 25 })
  })
  it('cuts a shift running past midnight at 24:00', () => {
    const night = { ...shift('n', D1, '22:00', '23:00'), endAt: at(D2, '02:00') }
    const w = timelineWindow([night])!
    expect(w.endMinute).toBe(24 * 60)
    expect(barLayout(night, w)).toEqual({ left: 0, width: 100 })
  })
  it('puts overlapping shifts of one zone in separate lanes, other zones independent', () => {
    const a = shift('a', D1, '08:00', '12:00')
    const b = shift('b', D1, '10:00', '13:00')
    const c = shift('c', D1, '13:00', '14:00')
    const d = { ...shift('d', D1, '08:00', '12:00'), zoneId: 'z2' }
    const lanes = assignShiftLanes([a, b, c, d])
    expect(lanes.get('a')).toEqual({ lane: 0, lanes: 2 })
    expect(lanes.get('b')).toEqual({ lane: 1, lanes: 2 })
    expect(lanes.get('c')).toEqual({ lane: 0, lanes: 1 })
    expect(lanes.get('d')).toEqual({ lane: 0, lanes: 1 })
  })
})

describe('sortMyShifts', () => {
  it('puts today first, then upcoming days ascending, then past days newest first', () => {
    const shifts = [
      shift('past', '2030-03-03', '08:00', '12:00'),
      shift('tomorrow', D2, '08:00', '12:00'),
      shift('today-pm', D1, '13:00', '17:00'),
      shift('today-am', D1, '08:00', '12:00'),
    ]
    expect(sortMyShifts(shifts, now).map((s) => s.id)).toEqual(['today-am', 'today-pm', 'tomorrow', 'past'])
  })
})

describe('forms', () => {
  const base = { staffId: 's1', zoneId: 'z1', startAt: `${D1}T08:00`, endAt: `${D1}T12:00` }
  it('requires staff, zone and an end after the start', () => {
    expect(shiftFormSchema.safeParse(base).success).toBe(true)
    const bad = shiftFormSchema.safeParse({ ...base, staffId: '', endAt: `${D1}T08:00` })
    expect(bad.success).toBe(false)
    const messages = bad.success ? [] : bad.error.issues.map((i) => i.message)
    expect(messages).toContain('Vui lòng chọn nhân sự')
    expect(messages).toContain('Giờ kết thúc phải sau giờ bắt đầu')
  })
  it('converts form values to ISO input', () => {
    expect(toShiftInput(base)).toEqual({
      staffId: 's1', zoneId: 'z1', startAt: new Date(`${D1}T08:00`).toISOString(), endAt: new Date(`${D1}T12:00`).toISOString(),
    })
  })
  it('finds existing shifts of the same staff overlapping a draft', () => {
    const mine = shift('m', D1, '11:00', '13:00')
    const other = { ...shift('o', D1, '08:00', '12:00'), staffId: 's2' }
    const touching = shift('t', D1, '12:00', '14:00')
    expect(overlappingShifts(toShiftInput(base), [mine, other, touching]).map((s) => s.id)).toEqual(['m'])
  })
  it('requires a zone and a description of at least 10 characters for an incident', () => {
    expect(incidentFormSchema.safeParse({ zoneId: 'z1', description: 'Cửa kẹt cứng' }).success).toBe(true)
    expect(incidentFormSchema.safeParse({ zoneId: '', description: 'Cửa kẹt cứng' }).success).toBe(false)
    expect(incidentFormSchema.safeParse({ zoneId: 'z1', description: ' ngắn ' }).success).toBe(false)
  })
})
