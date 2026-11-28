import { formatDistanceStrict } from 'date-fns'
import { vi } from 'date-fns/locale'
import type { StatusMap } from '@/components/StatusBadge'
import type { Device, DeviceKind, DeviceStatus, Reading, Zone } from '@/domain'
import { zoneLoad, type ZoneLoadLevel } from '@/lib/domain/iot'

export const DEVICE_KIND_LABEL: Record<DeviceKind, string> = {
  people_counter: 'Đếm người',
  temp_sensor: 'Cảm biến nhiệt',
  nfc_gate: 'Cổng NFC',
  beacon: 'Beacon',
}

export const DEVICE_STATUS: StatusMap<DeviceStatus> = {
  online: { label: 'Trực tuyến', tone: 'success' },
  offline: { label: 'Mất kết nối', tone: 'danger' },
  warning: { label: 'Cảnh báo', tone: 'warning' },
}

export const LOAD_LABEL: Record<ZoneLoadLevel, string> = { normal: 'Bình thường', busy: 'Đông', over: 'Quá tải' }

/** Current state of one zone: latest people count (and its time), latest temperature, load. `null` = no reading yet. */
export interface ZoneSnapshot {
  zone: Zone
  people: number | null
  temperature: number | null
  /** Time of the latest people reading. */
  at: string | null
  load: { pct: number; level: ZoneLoadLevel } | null
}

const newer = (a: Reading, b: Reading | undefined): boolean => !b || Date.parse(a.at) > Date.parse(b.at)

/** Latest people and temperature reading per zone (readings may come in any order). */
export function zoneSnapshots(zones: readonly Zone[], readings: readonly Reading[]): ZoneSnapshot[] {
  const latestPeople = new Map<string, Reading>()
  const latestTemp = new Map<string, Reading>()
  for (const r of readings) {
    if (r.people !== undefined && newer(r, latestPeople.get(r.zoneId))) latestPeople.set(r.zoneId, r)
    if (r.temperature !== undefined && newer(r, latestTemp.get(r.zoneId))) latestTemp.set(r.zoneId, r)
  }
  return zones.map((zone) => {
    const p = latestPeople.get(zone.id)
    const people = p?.people ?? null
    return {
      zone,
      people,
      temperature: latestTemp.get(zone.id)?.temperature ?? null,
      at: p?.at ?? null,
      load: people === null ? null : zoneLoad(people, zone.capacity),
    }
  })
}

export type IotAlertKind = 'zone_over' | 'zone_busy' | 'device_offline'

export interface IotAlert {
  id: string
  kind: IotAlertKind
  severity: 'danger' | 'warning'
  title: string
  description: string
  at: string
}

function zoneAlert(s: ZoneSnapshot): IotAlert | null {
  if (!s.load || s.load.level === 'normal' || s.at === null) return null
  const over = s.load.level === 'over'
  return {
    id: `zone-${s.zone.id}`,
    kind: over ? 'zone_over' : 'zone_busy',
    severity: over ? 'danger' : 'warning',
    title: `${s.zone.name} ${over ? 'quá tải' : 'đông người'}`,
    description: `${s.people ?? 0}/${s.zone.capacity} người (${Math.round(s.load.pct)}%)`,
    at: s.at,
  }
}

/** Alerts to show now: busy/over zones (by latest reading) and offline devices, newest first. */
export function deriveAlerts(snapshots: readonly ZoneSnapshot[], devices: readonly Device[], zones: readonly Zone[]): IotAlert[] {
  const zoneName = new Map(zones.map((z) => [z.id, z.name]))
  const alerts: IotAlert[] = snapshots.map(zoneAlert).filter((a): a is IotAlert => a !== null)
  for (const d of devices) {
    if (d.status !== 'offline') continue
    alerts.push({
      id: `device-${d.id}`,
      kind: 'device_offline',
      severity: 'warning',
      title: `Thiết bị ${d.id} mất kết nối`,
      description: `${DEVICE_KIND_LABEL[d.kind]} · ${zoneName.get(d.zoneId) ?? '—'}`,
      at: d.lastSeen,
    })
  }
  return alerts.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}

export interface DeviceRow {
  device: Device
  zoneName: string
}

/** Devices with the name of their zone ("—" when unknown). */
export function deviceRows(devices: readonly Device[], zones: readonly Zone[]): DeviceRow[] {
  const zoneName = new Map(zones.map((z) => [z.id, z.name]))
  return devices.map((device) => ({ device, zoneName: zoneName.get(device.zoneId) ?? '—' }))
}

/** "3 phút trước" style distance from `now`. */
export function formatRelativeTime(iso: string, now: Date): string {
  return formatDistanceStrict(new Date(iso), now, { addSuffix: true, locale: vi })
}
