import type { Vector3 } from 'three'
import type { Simulation } from './dynamics'
import { poolDisplacement, poolStage } from './ripples'
import type { Settings } from './settings'
import { outsidePool, type Terrain } from './terrain'

const empty = new Float32Array(0)
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
export const diveCurve = (n: number) => {
  const v = clamp(n, 0, 1)
  return v * v * v * (10 + v * (6 * v - 15))
}
export const diveRise = (travel: number, phase: number) => .5 * travel * (1 - Math.cos(2 * Math.PI * phase))
const clearance = .11
type Surface = Pick<Simulation, 'time' | 'poolLevel' | 'floor'>
export type DiveState = { progress: number, phase: number, age: number, touched: boolean }

// Follow connected water, avoiding isolated pools beyond the cliffs.
// The left and right limits change by at most a metre per metre of Z.
// A dolly or orbit can slide along either bank without switching lanes.
type Interval = { left: number, right: number }
function channel(terrain: Terrain, span: number) {
  const step = terrain.spacing
  const end = span / 2 - .5
  function interval(z: number, last?: Interval) {
    const x0 = last ? clamp(-.5, last.left, last.right) : -.5
    let best = -Infinity, result: Interval | undefined
    for (let x = Math.ceil(-end / step) * step; x <= end; x += step) {
      if (terrain.bedHeight(x, z) > -.56) continue
      const a = x
      while (x <= end && terrain.bedHeight(x, z) <= -.56) x += step
      const b = x - step
      if (b - a < .95) continue
      const inset = Math.min(.55, (b - a) * .4)
      const left = Math.max(a + inset, last ? last.left - step : -end)
      const right = Math.min(b - inset, last ? last.right + step : end)
      if (right - left < .12) continue
      const score = Math.min(4, right - left) - 3 * Math.abs(clamp(x0, left, right) - x0)
      if (score <= best) continue
      best = score
      result = { left, right }
    }
    return result
  }
  // Prefer the broad continuous channel downstream of the landing.
  let start = 0, rows: Interval[] = [], best = -Infinity
  let first = 0, run: Interval[] = []
  const finish = () => {
    if (!run.length) return
    const mid = first + run.length * step / 2
    const score = run.length * step - .7 * Math.abs(mid - 10)
    if (score > best) { rows = run; start = first; best = score }
    run = []
  }
  for (let z = Math.ceil(13.35 / step) * step - 12; z < span - 12.5; z += step) {
    let row = interval(z, run.at(-1))
    if (!row && run.length) {
      finish()
      row = interval(z)
    }
    if (!run.length) first = z
    if (row) run.push(row)
  }
  finish()
  // The forward pass limits expansion. Anticipate contractions too.
  for (let i = rows.length - 2; i >= 0; i--) {
    const cur = rows[i], next = rows[i + 1]
    if (!cur || !next) continue
    cur.left = Math.max(cur.left, next.left - step)
    cur.right = Math.min(cur.right, next.right + step)
  }
  return { start, step, rows }
}

const channels = new WeakMap<Float32Array, ReturnType<typeof channel>>()
function approach(eye: Vector3, amount: number, s: Settings, terrain?: Terrain) {
  const width = s.basin / 2 - .35
  let x = clamp(eye.x, -width, width)
  let z = clamp(eye.z, -11.65, s.basin - 12.35)
  if (terrain) {
    let pool = channels.get(terrain.cameraBed)
    if (!pool) {
      pool = channel(terrain, s.basin)
      channels.set(terrain.cameraBed, pool)
    }
    const { start, step, rows } = pool
    const index = clamp((z - start) / step, 0, rows.length - 1)
    const a = rows[Math.floor(index)], b = rows[Math.ceil(index)]
    if (a && b) {
      const t = index % 1
      x = clamp(x, a.left + t * (b.left - a.left), a.right + t * (b.right - a.right))
      z = start + index * step
    }
  }
  eye.x += amount * (x - eye.x)
  eye.z += amount * (z - eye.z)
}

/** The camera owns immersion. Audio, optical effects and the live
 * instrument all see the same surface sample and crossing history. */
export class DiveTrack {
  active = false
  surface = 0
  origin = 0
  height = 0
  minimum = 0
  depth = 0
  immersion = 0
  wet = 0
  age = 0
  phase = 0
  progress = 0
  limited = false
  private touched = false

  reset() {
    this.active = this.touched = this.limited = false
    this.surface = this.depth = this.immersion = this.wet = this.age = 0
    this.phase = this.progress = 0
    this.origin = this.height = this.minimum = 0
  }

  snapshot(): DiveState {
    return { progress: this.progress, phase: this.phase, age: this.age, touched: this.touched }
  }
  restore(state: DiveState) {
    this.active = true
    this.progress = state.progress
    this.phase = state.phase
    this.age = state.age
    this.touched = state.touched
  }

  // Camera movement has the same time base as Orbit and Crane. The
  // repeated rise starts at the end of the initial descent. Integrating
  // turns lets a rate edit change speed without moving the current phase.
  advance(dt: number, s: Settings, reduced: boolean) {
    const entering = !this.active || this.progress < 1
    const duration = reduced ? 0 : s.diveEase
    const remaining = duration * (1 - this.progress)
    const entry = Math.min(dt, remaining)
    this.progress = entry < remaining ? this.progress + entry / duration : 1
    // Turning Repeat off finishes the stroke. The low point has zero
    // velocity, so the transition into a fixed height is continuous.
    const cycling = !reduced && s.diveTravel > 0 && (s.diveLoop || this.phase > 0)
    if (cycling) {
      const next = this.phase + (dt - entry) / s.divePeriod
      this.phase = !s.diveLoop && next >= 1 ? 0 : next % 1
    } else this.phase = 0
    const drying = this.touched && this.depth <= 0
    if (drying) this.age += dt
    return entering || cycling || drying
  }

  compose(eye: Vector3, s: Settings, reduced: boolean, terrain?: Terrain, sim?: Surface) {
    if (!s.diveEase || reduced) this.progress = 1
    if (reduced || !s.diveTravel) this.phase = 0
    const p = this.progress
    approach(eye, diveCurve(p / .64), s, terrain)
    const datum = this.sample(eye, s, terrain, sim)
    const requested = s.diveHeight + diveRise(s.diveTravel, this.phase)
    this.limited = requested < this.minimum
    eye.y = Math.max(datum + this.minimum, eye.y + diveCurve(p) * (requested - this.origin))
    this.height = eye.y - datum
    this.crossing(eye.y, s)
  }

  /** Fly straight down at the current X/Z. Discard travel blocked by the
   * bottom so reversing the control lifts the eye on the very next frame. */
  lower(eye: Vector3, descent: number, s: Settings, dt: number, terrain?: Terrain, sim?: Surface) {
    const start = eye.y
    const land = terrain?.at(eye.x, eye.z) ?? -s.depth
    if (outsidePool(eye, s.basin)) {
      this.reset()
      eye.y = Math.min(start, Math.max(.12, land + clearance, start - descent))
    } else {
      const datum = this.sample(eye, s, terrain, sim)
      const bottom = Math.max(land + clearance, datum + this.minimum)
      this.limited = start - descent < bottom
      eye.y = Math.min(start, Math.max(bottom, start - descent))
      this.height = eye.y - datum
      this.crossing(eye.y, s, dt)
    }
    return start - eye.y
  }

  /** A recorded eye already has its position. */
  observe(eye: Vector3, s: Settings, dt: number, terrain?: Terrain, sim?: Surface) {
    this.sample(eye, s, terrain, sim)
    this.crossing(eye.y, s, dt)
  }

  // A hard floor can be dry. Otherwise tides move the datum and individual
  // swells can pass over the lens independently of the requested height.
  private sample(eye: Vector3, s: Settings, terrain?: Terrain, sim?: Surface) {
    const { x, y, z } = eye
    const time = sim?.time ?? 0, tide = poolStage(s, time)
    this.active = true
    this.surface = sim?.poolLevel(s, x, z) ?? poolDisplacement(s, time, x, z, empty, tide)
    const datum = s.hardFloor ? this.surface : tide
    const floor = s.hardFloor ? sim?.floor?.sample(x, z, 0) ?? this.surface : -s.depth
    this.minimum = Math.max(floor, terrain?.bedHeight(x, z) ?? floor) + clearance - datum
    this.limited = false
    this.origin = this.height = y - datum
    return datum
  }

  private crossing(y: number, s: Settings, dt = 0) {
    if (this.touched && this.depth <= 0) this.age += dt
    this.depth = this.surface - y
    this.immersion = diveCurve((this.depth + .045) / .09)
    if (this.depth > 0) {
      this.touched = true
      this.age = 0
    } else if (this.age >= s.diveDry) this.touched = false
    const residual = this.depth > 0 ? 1 : s.diveDry ? 1 - diveCurve(this.age / s.diveDry) : 0
    this.wet = this.touched ? residual * s.diveWet * .01 : 0
  }
}
