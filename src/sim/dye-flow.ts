import { boilAmount, boilSpan } from '@waterfallsim/studio/scene/boil-away'
import { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { riverAt, riverReach, stationVelocity, stationWidth } from '@waterfallsim/studio/scene/channel'
import { riverFlow, riverVelocity } from '@waterfallsim/studio/scene/discharge'
import { dyeCurrent, type DyeCurrent, type DyeLanding } from '@waterfallsim/studio/scene/dye-current'
import { airTime, fallTime, LIP } from '@waterfallsim/studio/scene/nappe'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { HardFloor } from '@waterfallsim/studio/scene/hard-floor'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'

// Ordered sections through three material lines. Keep x in bank fractions,
// z in negative upstream metres then normalized flight time, and switch to
// world (x,z) at impact. No screen coordinates enter this state.
export const dyeLimit = 320
export interface DyePoint {
  x: number
  z: number
  stage: 0 | 1 | 2 // connected river and jet, pool, or discharged
}
export interface DyeRow {
  points: [DyePoint, DyePoint, DyePoint]
  radius: number
  dose: number
  mark: number
  joined: boolean
  landed: boolean
}

const tau = 2 * Math.PI
const bank = (u: number) => Math.max(-0.5, Math.min(0.5, u))
const f = Math.fround
export const dyeDiffusion = (s: Settings) => 0.018 * (s.dyeMix / 100) ** 2

export function dyeSource(s: Settings, x: number, z: number) {
  const hit = riverAt(s, x, z)
  if (!hit) return
  return { dyeStation: Math.min(100, (100 * hit.d) / s.riverLength), dyeAcross: 100 * hit.u }
}

function drift(p: DyePoint, s: Settings, water: DyeCurrent, dt: number, bed?: Terrain) {
  const { vx, vz } = water.velocity(p.x, p.z)
  const x = p.x + dt * vx,
    z = p.z + dt * vz
  if (Math.abs(x) > s.basin / 2 || z < -12 || z > s.basin - 12) {
    p.stage = 2
    return
  }
  // Slide along solid cells at the shore. Keep the old point if both
  // components meet dry land. The rendered bank provides the final clip.
  if (bed && bed.at(x, z) > 0) {
    if (bed.at(x, p.z) <= 0) p.x = f(x)
    else if (bed.at(p.x, z) <= 0) p.z = f(z)
  } else {
    p.x = f(x)
    p.z = f(z)
  }
}

export class DyeFlow {
  readonly rows: DyeRow[] = []
  revision = 0
  level = 0
  hit = 0
  // The warp texture repeats every 512 units. Keep its three signed
  // distances small and pause them with this print, even in long sets.
  travel = 0
  flight = 0
  pool = 0
  /** Where the last step landed. The eddies wind up with distance from it. */
  landing: DyeLanding | undefined
  private pulse = 0
  private sweep = 0
  private manual = 0
  private wait = 0
  private feeding = false
  private started = false
  private previous: DyeSnapshot | undefined

  clear() {
    this.started = false
    this.previous = undefined
    this.landing = undefined
    this.rows.length = 0
    this.travel = this.flight = this.pool = 0
    this.sweep = this.pulse = this.manual = this.wait = this.level = this.hit = 0
    this.feeding = false
    this.revision++
  }

  wash() {
    const previous = this.rows.length ? this.snapshot() : this.previous
    this.clear()
    this.started = true
    this.previous = previous
  }
  get canUndoWash() {
    return !!this.previous
  }
  undoWash() {
    if (!this.previous) return false
    this.restore(this.previous)
    return true
  }

  /** Deliver the first drop synchronously so the picked point can be
   * inspected while paused. Resume the rest on the simulation clock. */
  dispense(s: Settings) {
    if (!s.dyeEnabled || !s.riverEnabled || s.dyeHold || !s.dyeDose || s.freeze >= 100) return false
    this.started = true
    this.sweep = 0
    this.manual = s.dyeDuration
    this.release(s, false)
    this.revision++
    return true
  }

  private automatic(s: Settings) {
    return s.dyeFeed === 'Continuous' || (s.dyeFeed === 'Pulse' && this.pulse * s.dyeInterval < s.dyeDuration)
  }

  get sourceMark() {
    return Math.sin(tau * this.sweep)
  }
  private release(s: Settings, joined: boolean) {
    const d = (s.riverLength * s.dyeStation) / 100
    const mark = this.sourceMark
    const u = bank((s.dyeAcross + mark * s.dyeSweep) / 100)
    const width = stationWidth(s, d)
    const spacing = (0.39 * s.dyeWidth * s.dyeSplit) / (100 * width)
    const outlet = (n: number): DyePoint => ({ x: f(bank(u + n * spacing)), z: f(-d), stage: 0 })
    if (this.rows.length === dyeLimit) {
      // Taper the last sixteen old sections as new feed displaces them.
      // Long-lived colour fades out instead of leaving a moving cut.
      for (let i = 1; i <= 16; i++) {
        const tail = this.rows[i]
        if (tail) tail.dose = f((tail.dose * i) / (i + 1))
      }
      this.rows.shift()
    }
    const dose = Math.min(3, s.dyeDose * (this.manual > 0 && this.automatic(s) ? 2 : 1))
    this.rows.push({
      points: [outlet(-1), outlet(0), outlet(1)],
      radius: f(0.37 * s.dyeWidth),
      dose: f(dose),
      mark: f(mark),
      joined,
      landed: false,
    })
    // Leave space in a slow current for even the first section to reach
    // the pool. Short pulses still get an immediate leading section.
    const speed = Math.abs(stationVelocity(s, d, u).advance)
    const trip = d / Math.max(0.001, speed) + airTime(s) / Math.max(0.001, Math.abs(s.fallDirection))
    this.wait = Math.min(1, Math.max(1 / 24, trip / (dyeLimit * 0.65)))
    this.feeding = true
  }

  /** Lead in on a private copy of the river clock. Use the maximum
   * release rate of 24 sections/s so a cold start is bounded to 192 steps.
   * A paused opening still gets a trace. Restores and washed prints never
   * run a second time, and a past impact cannot fire the live instruments.
   * It comes down a cord with as many coils ahead as the one in the picture. */
  prime(s: Settings, time: number, bed?: Terrain, replace = false, coils = 0) {
    if (
      (!replace && this.started) ||
      !s.dyeLead ||
      !s.dyeEnabled ||
      !s.riverEnabled ||
      !s.dyeDose ||
      s.dyeFeed === 'Manual' ||
      s.freeze >= 100
    )
      return false
    if (replace) this.wash()
    this.started = true
    const source = s.dyeHold ? Object.assign(draftFrame(s), { dyeHold: false }) : s
    const clock = new CascadeTransit(coils)
    const flight = fallTime(source)
    const flow = riverFlow(source)
    const steps = Math.ceil(24 * s.dyeLead)
    const from = time - s.dyeLead
    for (let i = 0; i < steps; i++) {
      const dt = Math.min(1 / 24, s.dyeLead - i / 24)
      clock.advance(source, dt, flow, flight, from)
      this.step(source, clock, from + i / 24 + dt, dt, bed)
    }
    this.hit = 0
    return true
  }
  advance(s: Settings, transit: CascadeTransit, time: number, dt: number, bed?: Terrain, floor?: HardFloor) {
    if (!this.started && s.dyeLead) this.prime(s, time - dt, bed, false, transit.coilLead(s))
    this.step(s, transit, time, dt, bed, floor)
  }
  private step(s: Settings, transit: CascadeTransit, time: number, dt: number, bed?: Terrain, floor?: HardFloor) {
    this.hit = 0
    if (!s.dyeEnabled || !s.riverEnabled || s.dyeHold || s.freeze >= 100) return
    this.level = this.level < 0.0001 ? 0 : this.level * Math.exp(-dt / 0.135)
    if (!this.rows.length && s.dyeFeed === 'Manual' && !this.manual) return
    this.started = true
    const on = s.dyeDose > 0 && (this.manual > 0 || this.automatic(s))
    if (!on) this.feeding = false
    else if (!this.feeding || this.wait <= 1e-9) this.release(s, this.feeding)
    this.manual = Math.max(0, this.manual - dt)
    this.wait = Math.max(0, this.wait - dt)
    this.sweep = (this.sweep + dt / s.dyePeriod) % 1
    this.pulse = (this.pulse + dt / s.dyeInterval) % 1
    if (!this.rows.length) return

    const water = dyeCurrent(s, transit, time, undefined, bed)
    const floorDye = s.hardFloor && (s.labFloor ?? 0) > 0
    this.landing = s.dyeCurls ? water.landing() : undefined
    const rate = s.fallDirection / airTime(s)
    // Dye goes up with the threads that boil away, the same ones in each row.
    const boiling = boilAmount(s), [, gone] = boilSpan(s)
    const boiledOff = (x: number) => boiling > 0 && (97.31 * (x + 1)) % 1 < boiling
    const speed = riverVelocity(s)
    this.travel = (this.travel + dt * speed) % 512
    this.flight = (this.flight + dt * rate * LIP) % 512
    this.pool = (this.pool + dt * water.scale) % 512
    const reach = riverReach(s)
    const feed = reach.flow
    const turbulence = s.riverLinked ? s.turbulence : s.riverTurbulence
    const stirring = 0.00033 * s.dyeStir * turbulence
    const dilution = 2 ** (-dt / s.dyeDecay)
    const spread = 2 * dyeDiffusion(s) * dt
    let alive = 0,
      gap = false
    for (const row of this.rows) {
      const radius = f(Math.sqrt(row.radius * row.radius + spread))
      row.dose = f((row.dose * dilution * row.radius) / radius)
      row.radius = radius
      let wet = false
      if (row.dose > 0.002)
        for (const p of row.points) {
          if (p.stage === 2) continue
          let left = dt
          if (p.stage === 0 && p.z < 0) {
            const { advance: vz } = stationVelocity(s, -p.z, p.x, speed, reach)
            const dz = vz * dt
            const turn = Math.sin(2.8 * p.z + 1.1 * time + 5 * p.x) + 0.57 * Math.sin(6.3 * p.z - 2 * time)
            p.x = f(bank(p.x + stirring * turn * dz * (1 - 4 * p.x * p.x)))
            left = p.z + dz > 0 ? dt + p.z / vz : 0
            p.z = f(Math.min(0, p.z + dz))
            if (p.z < -s.riverLength - 1e-6) p.stage = 2
          }
          if (p.stage === 0 && p.z >= 0 && left > 0) {
            if (p.z === 0 && (!feed || (rate < 0 && speed >= 0))) left = 0
            const next = p.z + left * rate
            if (next >= gone && boiledOff(p.x)) p.stage = 2
            else if (next >= 1 && rate > 0) {
              left = (next - 1) / rate
              const foot = water.touch(p.x)
              p.x = f(foot.x)
              p.z = f(foot.z)
              p.stage = 1
              this.level = Math.max(this.level, row.dose)
              if (!row.joined && !row.landed) this.hit = Math.max(this.hit, row.dose)
              row.landed = true
            } else {
              // A reversed jet can hand a parcel back only to an upstream
              // current. Opposed independent currents meet at the lip.
              p.z = f(next < 0 ? Math.min(0, stationVelocity(s, 0, p.x, speed, reach).advance) * (next / rate) : next)
            }
          }
          if (p.stage === 1) {
            // A lead-in has no historical depth field. Wait at the foot
            // of the sheet until the next physical tick supplies one.
            if (floorDye) floor?.moveMarker(p, left * water.scale)
            else drift(p, s, water, left, bed)
          }
          if (p.stage !== 2) wet = true
        }
      if (wet) {
        if (gap) row.joined = false
        this.rows[alive++] = row
      }
      gap = !wet
    }
    this.rows.length = alive
    this.revision++
  }

  snapshot(preserveClear = false) {
    if (
      !(preserveClear && this.started) &&
      !this.rows.length &&
      !this.sweep &&
      !this.pulse &&
      !this.manual &&
      !this.level
    )
      return
    return {
      travel: this.travel,
      flight: this.flight,
      pool: this.pool,
      pulse: this.pulse,
      sweep: this.sweep,
      manual: this.manual,
      wait: this.wait,
      feeding: this.feeding,
      level: this.level,
      rows: pack(this.rows),
      ...(this.landing && { landing: btoa(String.fromCharCode(...new Uint8Array(this.landing.buffer))) }),
    }
  }
  restore(snapshot?: DyeSnapshot) {
    this.clear()
    if (!snapshot) return
    this.started = true
    const { rows, landing, ...clock } = snapshot
    Object.assign(this, clock)
    this.landing = landing === undefined ? undefined : unpackLanding(landing)
    this.rows.push(...unpack(rows))
  }
  copy(other: DyeFlow) {
    this.clear()
    this.started = other.started
    this.landing = other.landing?.slice()
    this.travel = other.travel
    this.flight = other.flight
    this.pool = other.pool
    this.sweep = other.sweep
    this.pulse = other.pulse
    this.manual = other.manual
    this.wait = other.wait
    this.level = other.level
    this.feeding = other.feeding
    for (const row of other.rows) {
      const [a, b, c] = row.points
      this.rows.push({ ...row, points: [{ ...a }, { ...b }, { ...c }] })
    }
  }
}

export type DyeSnapshot = NonNullable<ReturnType<DyeFlow['snapshot']>>

// Each section needs nine binary32 numbers and one flag byte. Use the
// exact integration precision in scene files and links. Validate bounds
// before mutating the live simulation, including the packed stage bits.
const stride = 37
function pack(rows: readonly DyeRow[]) {
  const data = new Uint8Array(stride * rows.length)
  const view = new DataView(data.buffer)
  let i = 0
  for (const row of rows) {
    let flags = +row.joined + 2 * +row.landed
    for (const point of row.points) {
      view.setFloat32(i, point.x, true)
      view.setFloat32(i + 4, point.z, true)
      flags = flags * 4 + point.stage
      i += 8
    }
    view.setFloat32(i, row.radius, true)
    view.setFloat32(i + 4, row.dose, true)
    view.setFloat32(i + 8, row.mark, true)
    data[i + 12] = flags
    i += 13
  }
  return btoa(String.fromCharCode(...data))
}

function invalid(): never {
  throw Error('Invalid dye state')
}
function bounded(n: unknown, lo: number, hi: number) {
  if (typeof n !== 'number' || !Number.isFinite(n) || n < lo || n > hi) invalid()
  return n
}
function unpackLanding(raw: string): DyeLanding {
  if (raw.length !== 48) invalid()
  const data = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0))
  if (data.length !== 36) invalid()
  const landing = new Float32Array(data.buffer)
  for (const n of landing) bounded(n, -200, 200)
  return landing
}
function unpack(raw: string) {
  if (raw.length > 4 * Math.ceil((stride * dyeLimit) / 3)) invalid()
  const data = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0))
  if (data.length % stride || data.length > stride * dyeLimit) invalid()
  const view = new DataView(data.buffer)
  const rows: DyeRow[] = []
  for (let i = 0; i < data.length; i += stride) {
    const flags = view.getUint8(i + 36)
    const point = (index: number): DyePoint => {
      const stage = (flags >> (4 - index * 2)) & 3
      if (stage !== 0 && stage !== 1 && stage !== 2) invalid()
      const x = view.getFloat32(i + 8 * index, true)
      const z = view.getFloat32(i + 8 * index + 4, true)
      if (!stage) {
        bounded(x, -0.5, 0.5)
        bounded(z, -20, 1)
      } else {
        bounded(x, -60, 60)
        bounded(z, -60, 60)
      }
      return { stage, x, z }
    }
    rows.push({
      points: [point(0), point(1), point(2)],
      radius: bounded(view.getFloat32(i + 24, true), 0.001, 8),
      dose: bounded(view.getFloat32(i + 28, true), 0, 3),
      mark: bounded(view.getFloat32(i + 32, true), -1, 1),
      joined: !!(flags & 64),
      landed: !!(flags & 128),
    })
  }
  return rows
}

export function readDye(value: unknown): DyeSnapshot | undefined {
  if (value === undefined || value === null) return
  if (typeof value !== 'object') invalid()
  const o = value as Record<string, unknown>
  if (typeof o.feeding !== 'boolean' || typeof o.rows !== 'string') invalid()
  unpack(o.rows)
  if (o.landing !== undefined) {
    if (typeof o.landing !== 'string') invalid()
    unpackLanding(o.landing)
  }
  return {
    travel: bounded(o.travel, -512, 512),
    flight: bounded(o.flight, -512, 512),
    pool: bounded(o.pool, -512, 512),
    pulse: bounded(o.pulse, 0, 1),
    sweep: bounded(o.sweep, 0, 1),
    manual: bounded(o.manual, 0, 4),
    wait: bounded(o.wait, 0, 1),
    feeding: o.feeding,
    level: bounded(o.level, 0, 3),
    rows: o.rows,
    ...(o.landing !== undefined && { landing: o.landing }),
  }
}
