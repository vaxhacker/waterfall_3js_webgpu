/**
 * The reservoir behind the falls with its gate, spillway and outlet: how much
 * water stands where, and how much of it runs over the lip.
 */
import { landedShare } from '../boiling/boil-away'
import {
  basinLimit, gateFlow, maxDischarge, nominalHead, reservoirLimit, weirFlow, worksRunning,
} from './headworks-design'
import { riverSupply } from '../inflow'
import type { Settings } from '../../settings/settings'
import type { SavedPart } from '../../core/state-part'
import { maxWaveSteps, stations, TransitTube } from '../falls/transit-tube'

type Sample = {
  time: number
  head: number
  level: number
  supply: number
  release: number
  arrival: number
  outlet: number
}

export type WorksReadout = Sample & {
  active: boolean
  gate: number
  sluice: number
  spill: number
  bypass: number
  overflow: number
  storage: number
  airborne: number
  basin: number
  residual: number
  history: readonly Sample[]
}

const frames = new WeakMap<Settings, Headworks>()

/** Bind only private control frames. A preset, A/B endpoint and other
 * simulations using the same authored settings must never share water. */
export function bindWorks(frame: Settings, works: Headworks) {
  frames.set(frame, works)
  return frame
}

export function carryWorks(source: Settings, frame: Settings) {
  if (source.worksEnabled) {
    const state = frames.get(source)
    if (state) frames.set(frame, state)
  }
}

export function worksFrame(s: Settings) {
  return frames.get(s)
}

// A diverter meters the channel through a contracted crest, then a
// travelling partition splits it into two outlets. In ordinary sluice mode
// the entire admitted flow goes over the lip. Only the latter stores water
// by lowering the gate, so the two modes have different surge behaviour.
function intake(s: Settings, head: number, opening: number) {
  return s.worksDivider ? s.worksCd * weirFlow(s.worksWidth, head, s.gravity)
    : gateFlow(head, opening, s.worksWidth, s.worksCd, s.gravity)
}

export function gateShare(s: Settings, opening: number) {
  return s.worksDivider ? opening / reservoirLimit : 1
}

function overCrest(s: Settings, head: number) {
  return weirFlow(s.worksSpill, head - s.worksCrest, s.gravity)
}

export function gateDischarge(s: Settings) {
  const state = frames.get(s)
  if (state?.active) return state.release
  const metered = Math.min(maxDischarge, intake(s, nominalHead, s.worksGate))
  return Math.min(maxDischarge, metered * gateShare(s, s.worksGate) + overCrest(s, nominalHead))
}

/** The reservoir lies upstream of the visible river. Compress its backwater
 * response inside the height of the fixed banks and the available draft. */
export function backwater(s: Settings) {
  if (!s.riverEnabled || !worksRunning(s)) return 0
  const state = frames.get(s)
  return state?.active ? Math.min(.22, .45 * s.riverDepth) * (state.head - nominalHead) : 0
}

export function readWorks(s: Settings): WorksReadout {
  const state = frames.get(s)
  if (state?.active && worksRunning(s)) return state
  const head = nominalHead
  const supply = riverSupply(s)
  const metered = Math.min(maxDischarge, intake(s, head, s.worksGate))
  const sluice = metered * gateShare(s, s.worksGate)
  const spill = Math.min(maxDischarge - sluice, overCrest(s, head))
  return {
    active: false, gate: s.worksGate, head, level: 0, time: 0, supply, sluice, spill,
    release: sluice + spill, arrival: 0, outlet: 0, bypass: metered - sluice, overflow: 0,
    storage: head * s.worksArea, airborne: 0, basin: 0, residual: 0, history: [],
  }
}

const format = {
  time: 1e9, gate: reservoirLimit, head: reservoirLimit, level: basinLimit,
  supply: maxDischarge, sluice: maxDischarge, spill: maxDischarge,
  arrival: maxDischarge, outlet: 500, bypass: 1e6, overflow: 1e6,
  storage: reservoirLimit * 650, basin: basinLimit * 950,
  initial: 1e9, supplied: 1e12, drained: 1e12,
}
type Counters = Record<keyof typeof format, number>
export type WorksSnapshot = Counters & { cells: number[] }
const fields = Object.keys(format) as (keyof Counters)[]

function readWorksSnapshot(value: unknown): WorksSnapshot | undefined {
  if (value == null) return
  const check = (x: unknown, limit: number) => {
    if (typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > limit)
      throw new Error('Invalid hydraulic quantity')
    return x
  }
  if (typeof value !== 'object') throw new Error('Invalid hydraulic record')
  const data = value as Record<string, unknown>
  if (!Array.isArray(data.cells) || data.cells.length !== stations) throw new Error('Invalid airborne inventory')
  const result = { cells: Array.from(data.cells, x => check(x, 1e9)) } as WorksSnapshot
  for (const key of fields) result[key] = check(data[key], format[key])
  if (result.sluice + result.spill > maxDischarge) throw new Error('Invalid hydraulic discharge')
  return result
}

const samplePeriod = 0.2
const historySeconds = 60

/** Two level pools in series, joined by CascadeTransit's metered sheet.
 * All quantities are SI. The balance tracks bulk discharge before foam,
 * spray, the visual pulse envelope and other optical subdivisions. */
export class Headworks implements WorksReadout, SavedPart<WorksSnapshot> {
  readonly tube = new TransitTube()
  readonly history: Sample[] = []
  private readonly stages = new Float64Array(maxWaveSteps + 1)
  private count = 0
  private sampleAt = 0
  active = false
  time = 0
  head = nominalHead
  level = 0
  gate = 0
  supply = 0
  arrival = 0
  sluice = 0
  spill = 0
  outlet = 0
  bypass = 0
  overflow = 0
  storage = 0
  basin = 0
  initial = 0
  supplied = 0
  drained = 0

  /** The discharge along the sheet of the same scene, from CascadeTransit. */
  constructor(private readonly sheet?: Readonly<Float32Array>) {}

  get release() { return this.sluice + this.spill }
  get airborne() { return this.tube.volume }
  get residual() {
    return this.initial + this.tube.seedVolume + this.supplied - this.drained - this.tube.shedVolume -
      this.storage - this.basin - this.airborne
  }

  clear() {
    if (!this.active) return
    this.active = false
    this.history.length = this.count = 0
    this.tube.clear()
    for (const key of fields) this[key] = 0
    this.head = nominalHead
  }

  copy(from: Headworks) {
    this.restore(from.snapshot())
  }

  begin(s: Settings, dt: number, previousLevel: number) {
    if (!this.active) {
      this.gate = s.worksGate
      this.active = true
      this.storage = nominalHead * s.worksArea
      this.level = s.hardFloor ? 0 : previousLevel
      this.basin = this.level * s.worksBasin
      this.initial = this.storage + this.basin
      this.sampleAt = 0
      this.stages[0] = this.level
    }
    const travel = dt * s.worksSpeed
    this.gate += Math.min(travel, Math.max(-travel, s.worksGate - this.gate))
    this.supply = riverSupply(s)
    this.supplied += this.supply * dt

    const head = Math.min(reservoirLimit, this.storage / s.worksArea)
    const available = this.storage + this.supply * dt
    const capacity = Math.min(maxDischarge, available / dt)
    const metered = Math.min(capacity, intake(s, head, this.gate))
    this.sluice = metered * gateShare(s, this.gate)
    const diverted = metered - this.sluice
    this.spill = Math.min(maxDischarge - this.sluice, Math.max(0, available / dt - metered), overCrest(s, head))
    const retained = Math.max(0, available - (metered + this.spill) * dt)
    this.storage = Math.min(retained, reservoirLimit * s.worksArea)
    this.head = Math.min(reservoirLimit, this.storage / s.worksArea)
    this.bypass = diverted + (retained - this.storage) / dt
    this.drained += diverted * dt + (retained - this.storage)
  }

  finish(s: Settings, dt: number, delivery: number) {
    const arrival = delivery * landedShare(s)
    // Vapor leaves the water budget before the basin or hard floor gets its share.
    this.drained += (delivery - arrival) * dt
    this.arrival = arrival
    const available = this.basin + arrival * dt
    // HardFloor owns the downstream grid and consumes the same arrival.
    // Opening that route also retires any previous pool as overbank loss.
    const depth = Math.min(basinLimit, this.basin / s.worksBasin)
    const capacity = weirFlow(s.worksOutlet, depth - s.worksSill, s.gravity)
    this.outlet = s.hardFloor ? arrival : Math.min(capacity, available / dt)
    const retained = Math.max(0, available - this.outlet * dt)
    this.basin = s.hardFloor ? 0 : Math.min(retained, s.worksBasin * basinLimit)
    this.level = Math.min(basinLimit, this.basin / s.worksBasin)
    this.overflow = (retained - this.basin) / dt
    this.drained += available - this.basin
    this.stages[++this.count % this.stages.length] = this.level
    this.time += dt
    if (this.time + 1e-9 >= this.sampleAt) {
      this.sampleAt += samplePeriod
      this.record()
    }
  }

  /** Interpolate within the physical tick that a GPU substep belongs to. */
  stage(ticksAgo: number, fraction: number) {
    if (ticksAgo < 0 || ticksAgo >= Math.min(maxWaveSteps, this.count)) return this.level
    const tick = this.count - ticksAgo
    const a = this.stages[(tick - 1) % this.stages.length]!
    const b = this.stages[tick % this.stages.length]!
    return a + (b - a) * fraction
  }

  private record() {
    const { time, head, level, supply, release, arrival, outlet } = this
    if (this.history.length >= historySeconds / samplePeriod + 1) this.history.shift()
    this.history.push({ time, head, level, supply, release, arrival, outlet })
  }

  inUse(s: Settings) {
    return s.worksEnabled
  }

  snapshot(): WorksSnapshot | undefined {
    if (!this.active) return
    const result = { cells: Array.from(this.tube.cells) } as WorksSnapshot
    for (const key of fields) result[key] = this[key]
    result.initial += this.tube.seedVolume
    result.drained += this.tube.shedVolume
    return result
  }

  read(value: unknown) {
    return readWorksSnapshot(value)
  }

  restore(data?: WorksSnapshot) {
    this.clear()
    if (!data) return
    for (const key of fields) this[key] = data[key]
    this.tube.restore(data.cells, this.sheet)
    this.active = true
    this.stages[0] = this.level
    this.sampleAt = this.time + samplePeriod
    this.record()
  }
}
