import type { Device, Reading, Zone } from '@/domain'
import { createRng, type Rng } from '@/mocks/rng'

const DEFAULT_INTERVAL_MS = 3000
const SEED = 20261123
const HALL_NAME = 'Sảnh chính'
const TEMP_MIN = 24
const TEMP_MAX = 31

export interface IotSimulatorOptions {
  eventId: string
  /** Zones of the event (with capacities); zones of other events are ignored. */
  zones: Zone[]
  /** Devices of the event; offline devices stay silent. */
  devices: Device[]
  /** Tick period, default 3000 ms. */
  intervalMs?: number
  /** Receives the readings produced by each tick. The caller decides whether to persist them. */
  onTick: (readings: Reading[]) => void
}

interface ZoneState {
  zone: Zone
  isHall: boolean
  /** Fraction of capacity this zone drifts towards (the hall's target oscillates instead). */
  base: number
  people: number
  velocity: number
  temperature: number
}

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))

/** The entrance hall: "Sảnh chính", else the first zone whose name starts with "Sảnh". */
function findHall(zones: Zone[]): Zone | undefined {
  return zones.find((z) => z.name === HALL_NAME) ?? zones.find((z) => z.name.startsWith('Sảnh'))
}

function initialState(zones: Zone[], rng: Rng): ZoneState[] {
  const hall = findHall(zones)
  return zones.map((zone) => {
    const isHall = zone.id === hall?.id
    const base = 0.25 + rng.next() * 0.45
    return {
      zone,
      isHall,
      base,
      people: Math.round(zone.capacity * (isHall ? 0.75 : base)),
      velocity: 0,
      temperature: TEMP_MIN + 1 + rng.next() * 4,
    }
  })
}

/** Advances one zone: damped random walk (inertia) towards its target, plus fresh check-ins at the hall. */
function step(state: ZoneState, n: number, rng: Rng): void {
  const { capacity } = state.zone
  const target = capacity * (state.isHall ? 0.8 + 0.17 * Math.sin(n / 5) : state.base)
  state.velocity = 0.6 * state.velocity + 0.2 * (target - state.people) + (rng.next() - 0.5) * capacity * 0.03
  const checkIns = state.isHall ? rng.int(0, 5) : 0
  state.people = clamp(Math.round(state.people + state.velocity) + checkIns, 0, capacity)
  state.temperature = clamp(state.temperature + (rng.next() - 0.5) * 0.6, TEMP_MIN, TEMP_MAX)
}

function reportingDevices(devices: Device[], zoneId: string): { counter?: Device; thermo?: Device } {
  const live = devices.filter((d) => d.zoneId === zoneId && d.status !== 'offline')
  const counter = live.find((d) => d.kind === 'people_counter') ?? live.find((d) => d.kind !== 'temp_sensor')
  return { counter, thermo: live.find((d) => d.kind === 'temp_sensor') }
}

/**
 * Starts a deterministic IoT ticker (fixed seed, so every start replays the same walk). Each tick emits one
 * people reading and, where a sensor exists, one temperature reading (24-31 °C) per zone. Returns the stop function.
 */
export function startIotSimulator(opts: IotSimulatorOptions): () => void {
  const { eventId, intervalMs = DEFAULT_INTERVAL_MS, onTick } = opts
  const zones = opts.zones.filter((z) => z.eventId === eventId)
  const devices = opts.devices.filter((d) => d.eventId === eventId)
  const rng = createRng(SEED)
  const states = initialState(zones, rng)
  let n = 0

  const timer = setInterval(() => {
    n++
    const at = new Date().toISOString()
    const readings: Reading[] = []
    for (const state of states) {
      step(state, n, rng)
      const { counter, thermo } = reportingDevices(devices, state.zone.id)
      if (counter) readings.push({ deviceId: counter.id, zoneId: state.zone.id, at, people: state.people })
      if (thermo) {
        readings.push({ deviceId: thermo.id, zoneId: state.zone.id, at, temperature: Math.round(state.temperature * 10) / 10 })
      }
    }
    onTick(readings)
  }, intervalMs)

  return () => clearInterval(timer)
}
