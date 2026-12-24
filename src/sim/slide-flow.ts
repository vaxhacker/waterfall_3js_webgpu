import { packRock, rockNoise, rockOut, rockRows, rockVectors, type RockProfile } from './rock-profile'
import { slideFront, slideShape, slides } from './rock-slide'
import type { Settings } from './settings'

// Water running down the front of rock-profile.ts, in lanes from the lip to the
// pool. slide.wgsl draws a mesh from the table, so both hold the same path.
export const slideLanes = 49
export const maxRows = 168
const heads = 4, profileAt = 4 * heads, laneAt = profileAt + 4 * rockVectors
const fallsAt = laneAt + 8 * slideLanes * maxRows
/** Where a lane lands on a ledge: its row, its strength, up to eight times. */
const landings = 8
export const slideFloats = fallsAt + 4 * slideLanes * landings
const G = 9.81
/** The flow the falls carry on a plain day, and what that is for each metre of
 * a lip as thin as it is drawn, in m² a second. */
const usual = 10.5, unit = .17
const friction = .022
const mix = (a: number, b: number, f: number) => a + (b - a) * f
const smooth = (a: number, b: number, n: number) => {
  const t = Math.min(1, Math.max(0, (n - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The stone sampled once, so that a change of flow asks for no noise again. */
interface Bed {
  p: RockProfile
  rows: number
  columns: number
  left: number
  step: number
  y: Float32Array
  z: Float32Array
  /** Middle and half width of the notch the water drains to, row by row. */
  middle: Float32Array
  half: Float32Array
  /** 1 on a ledge, 0 on a face. */
  level: Float32Array
}

function sampleBed(p: RockProfile): Bed {
  // Fewer, longer rows for a long slide, so that the table keeps its size.
  let cell = .055, rows = rockRows(p, cell)
  const wet = (r: ReturnType<typeof rockRows>) => {
    let n = r.count
    while (n > 2 && r.height(n - 2, p.x) < -.35) n--
    return n
  }
  while (wet(rows) > maxRows) rows = rockRows(p, cell *= 1.06)
  const count = wet(rows), columns = 129, reach = p.half + .2, left = p.x - reach, step = 2 * reach / (columns - 1)
  const y = new Float32Array(count * columns), z = new Float32Array(count * columns)
  for (let r = 0; r < count; r++) for (let c = 0; c < columns; c++) {
    const x = left + c * step
    y[r * columns + c] = rows.height(r, x)
    z[r * columns + c] = rockOut(p, x, y[r * columns + c]!)
  }
  const middle = new Float32Array(count), half = new Float32Array(count), level = new Float32Array(count)
  for (let r = 0; r < count; r++) {
    let m = p.steps[0]!.middle, h = p.steps[0]!.half
    const at = rows.height(r, p.x)
    p.steps.forEach((s, i) => {
      const back = i ? rows.height(rowOf(i), p.x) : s.y, drop = back - at
      if (drop <= 0) return
      const next = p.steps[i + 1]?.y ?? p.foot, below = Math.min(1, Math.max(0, (drop - s.nose) / Math.max(.05, s.y - s.nose - next)))
      // The water heads for the notch as soon as it reaches the ledge.
      const share = Math.min(1, 1.6 * (1 - (1 - Math.min(1, drop / s.nose)) ** s.curve))
      m = mix(m, s.middle, share)
      h = mix(h, s.half * mix(1, s.flare, below), share)
    })
    middle[r] = p.x + m
    half[r] = h
    const next = Math.min(count - 1, r + 1), here = Math.max(0, next - 1), c = columns >> 1
    const dy = y[here * columns + c]! - y[next * columns + c]!, dz = z[next * columns + c]! - z[here * columns + c]!
    level[r] = smooth(.55, .9, dz / Math.max(1e-4, Math.hypot(dy, dz)))
  }
  function rowOf(step: number) {
    // rockRows puts the back of each ledge first among its rows.
    let r = 0
    const want = p.steps[step]!.y
    while (r < rows.count - 1 && rows.height(r, p.x) > want + p.wander) r++
    let best = r
    for (; r < rows.count && rows.height(r, p.x) > want - p.wander; r++)
      if (Math.abs(rows.height(r, p.x) - want) < Math.abs(rows.height(best, p.x) - want)) best = r
    return best
  }
  return { p, rows: count, columns, left, step, y, z, middle, half, level }
}

interface Lane { x: number; w: number; v: number; q: number; time: number; air: boolean; z: number; vy: number; vz: number; foam: number; share: number }

/** March every lane from the lip to the pool, row by row. */
function run(bed: Bed, flow: number, out: Float32Array) {
  const { p, rows, columns, left, step, y, z } = bed, first = p.steps[0]!
  const lane = 2 * first.half / (slideLanes - 1), much = unit * Math.min(4, flow / usual)
  out.fill(0, laneAt)
  const lanes = Array.from({ length: slideLanes }, (_, i): Lane => {
    const share = 2 * i / (slideLanes - 1) - 1
    // Deeper and shallower places in the bed above the lip.
    const feed = .35 + 1.3 * smooth(.2, .8, .65 * rockNoise(3.1 * share + 9, 2.5, p.seed) + .35 * rockNoise(9 * share, 7.5, p.seed))
    const edge = 1 - .75 * smooth(.86, 1, Math.abs(share))
    return { x: p.x + first.middle + share * first.half, w: 0, v: 1.1, q: Math.max(1e-4, much * feed * edge), time: 0,
      air: false, z: 0, vy: 0, vz: 0, foam: 0, share }
  })
  const at = (field: Float32Array, r: number, x: number) => {
    const u = Math.min(columns - 1.001, Math.max(0, (x - left) / step)), c = Math.floor(u)
    return mix(field[r * columns + c]!, field[r * columns + c + 1]!, u - c)
  }
  const spacing = (i: number) => {
    const a = lanes[Math.max(0, i - 1)]!, b = lanes[Math.min(slideLanes - 1, i + 1)]!
    return Math.max(.1 * lane, (b.x - a.x) / (i && i < slideLanes - 1 ? 2 : 1))
  }
  const landed = new Uint8Array(slideLanes), deep = new Float32Array(slideLanes)
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < slideLanes; i++) deep[i] = lanes[i]!.q * lane / (spacing(i) * lanes[i]!.v)
    for (let i = 0; i < slideLanes; i++) {
      const l = lanes[i]!, yy = at(y, r, l.x), stone = at(z, r, l.x), k = laneAt + 8 * (r * slideLanes + i)
      const lift = l.air ? Math.max(0, l.z - stone) : 0
      out.set([l.x, yy, lift, l.time, l.air ? Math.hypot(l.vy, l.vz) : l.v, deep[i]!, l.foam, l.air ? 1 : 0], k)
      if (r === rows - 1) continue
      const y2 = at(y, r + 1, l.x), z2 = at(z, r + 1, l.x), down = Math.max(0, yy - y2)
      let dt: number
      if (l.air) {
        dt = (Math.sqrt(l.vy * l.vy + 2 * G * down) - l.vy) / G
        l.vy += G * dt
        l.z += l.vz * dt
        l.foam = Math.min(1, l.foam + 1.1 * dt)
        if (l.z <= z2) {
          // Stone catches the water. What went into it is lost to the splash.
          const dy = down, dz = z2 - stone, n = Math.max(1e-5, Math.hypot(dy, dz))
          const along = Math.max(0, (l.vy * dy + l.vz * dz) / n), into = Math.sqrt(Math.max(0, l.vy ** 2 + l.vz ** 2 - along ** 2))
          l.air = false
          l.v = Math.max(.55, .72 * along + .1 * into)
          l.foam = Math.min(1, .35 + .2 * into)
          if (into > .8 && landed[i]! < landings) {
            const m = fallsAt + 4 * (landed[i]!++ * slideLanes + i)
            out.set([r + 1, into, l.q / much, 0], m)
          }
        }
      } else {
        const across = (at(z, r, l.x + .06) - at(z, r, l.x - .06)) / .12
        const dz = z2 - stone, ds = Math.max(1e-4, Math.hypot(down, dz)), steep = down / ds
        dt = ds / l.v
        // Friction of a thin film over rough stone, and the pull along it.
        const drag = friction * l.v ** 3 / l.q
        l.v = Math.sqrt(Math.max(.2, l.v * l.v + 2 * ds * (G * steep - drag / (1 + drag * ds / (l.v * l.v)))))
        // Across: off whatever stands out, and from thick water to thin.
        const oy = -dz / Math.max(1e-3, down), lean = 1 + across * across + oy * oy
        const push = -G * (1 - steep) * (deep[Math.min(slideLanes - 1, i + 1)]! - deep[Math.max(0, i - 1)]!) / (2 * spacing(i))
        l.w += dt * Math.max(-9, Math.min(9, G * oy * across / lean + push))
        l.w *= Math.exp(-dt * (1.2 + 2.5 * bed.level[r]!))
        // Air gets in where fast water crosses beds, and leaves on a ledge.
        const rough = p.beds / .24 + .18, torn = smooth(1.6, 4.2, l.v) * (.35 + rough) * (.4 + .6 * steep)
        l.foam += (Math.min(1, torn) - l.foam) * (1 - Math.exp(-dt * (torn > l.foam ? 3.2 : 1.5)))
        // Thrown clear when the stone bends away faster than water falls.
        const fly = r + 2 < rows ? (() => {
          const y3 = at(y, r + 2, l.x), drop = Math.max(0, y2 - y3), vy2 = l.v * steep
          const t = (Math.sqrt(vy2 * vy2 + 2 * G * drop) - vy2) / G
          return z2 + l.v * dz / ds * t - at(z, r + 2, l.x)
        })() : 0
        if (fly > .006 + .02 * bed.level[r]! && r > 2) {
          l.air = true
          l.z = z2
          l.vy = l.v * steep
          l.vz = l.v * dz / ds
        }
      }
      l.time += dt
      const free = l.x + l.w * dt
      const goal = bed.middle[r + 1]! + l.share * bed.half[r + 1]!
      const pull = l.air ? 0 : mix(.10, .22, bed.level[r]!)
      const to = mix(free, goal, pull)
      l.w = mix(l.w, Math.max(-2.5, Math.min(2.5, (to - l.x) / Math.max(1e-3, dt))), l.air ? 0 : .5)
      l.x = to
    }
    for (let i = 1; i < slideLanes; i++) lanes[i]!.x = Math.max(lanes[i]!.x, lanes[i - 1]!.x + .12 * lane)
  }
  return lanes
}

/** The table for one scene, and what the pool and the clock need of it. */
export class SlideFlow {
  readonly data = new Float32Array(slideFloats)
  /** Eighths of the falls: where each enters the pool, and its share. */
  readonly strikes = new Float32Array(32)
  /** Middle, z and half width of the foot at the pool. */
  readonly foot = { x: 0, z: 0, half: 1 }
  /** From the lip to the pool, in seconds, for most of the water. */
  seconds = 0
  rows = 0
  private bed: Bed | undefined
  constructor(p: RockProfile) {
    this.shape(p)
  }
  get profile() {
    return this.bed!.p
  }
  shape(p: RockProfile) {
    this.bed = sampleBed(p)
    packRock(p, this.data.subarray(profileAt, laneAt))
  }
  solve(flow: number) {
    const { data, strikes } = this, bed = this.bed!, { rows } = bed
    run(bed, Math.max(.05, flow), data)
    this.rows = rows
    // Every lane ends at its own time. The strip of discharge is as long as the
    // mean one, so times are shares of the lane's own.
    let time = 0, much = 0, end = rows - 1
    while (end > 1 && data[laneAt + 8 * (end * slideLanes + (slideLanes >> 1)) + 1]! < 0) end--
    strikes.fill(0)
    let left = Infinity, right = -Infinity, z = 0
    for (let i = 0; i < slideLanes; i++) {
      const k = laneAt + 8 * (end * slideLanes + i), t = data[k + 3]!, q = data[k + 4]! * data[k + 5]!
      const x = data[k]!, zz = rockOut(bed.p, x, data[k + 1]!) + data[k + 2]!, e = Math.min(7, Math.floor(8 * i / slideLanes))
      time += t * q
      much += q
      z += zz * q
      left = Math.min(left, x)
      right = Math.max(right, x)
      strikes[4 * e]! += x * q
      strikes[4 * e + 1]! += zz * q
      strikes[4 * e + 2]! += q
      for (let r = 0; r < rows; r++) data[laneAt + 8 * (r * slideLanes + i) + 3]! /= t
    }
    this.seconds = time / much
    Object.assign(this.foot, { x: (left + right) / 2, z: z / much, half: (right - left) / 2 })
    for (let e = 0; e < 8; e++) {
      const q = strikes[4 * e + 2]!
      strikes[4 * e]! /= q
      strikes[4 * e + 1]! /= q
      strikes[4 * e + 2] = Math.min(1.4, 8 * q / much)
    }
    strikes[3] = 1
    data[8] = flow
    data.set([rows, slideLanes, this.seconds, end, this.foot.x, this.foot.z, this.foot.half, bed.p.steps.length], 0)
  }
  /** Give each vertex of the stone its distance from the water, in metres. The
   * wet stone beside a slide is wider below a place where water lands. */
  wet(vertices: Float32Array) {
    const { data } = this, { y, columns, left, step, rows } = this.bed!
    for (let k = 0; k < vertices.length; k += 8) {
      const x = vertices[k]!, height = vertices[k + 1]!
      const c = Math.min(columns - 1, Math.max(0, Math.round((x - left) / step)))
      let a = 0, b = rows - 1
      while (b - a > 1) {
        const m = (a + b) >> 1
        if (y[m * columns + c]! > height) a = m
        else b = m
      }
      const at = laneAt + 8 * a * slideLanes
      let i = 0, j = slideLanes - 1
      while (j - i > 1) {
        const m = (i + j) >> 1
        if (data[at + 8 * m]! > x) j = m
        else i = m
      }
      const gap = Math.min(Math.abs(x - data[at + 8 * i]!), Math.abs(x - data[at + 8 * j]!))
      const wide = Math.max(.05, .6 * (data[at + 8 * j]! - data[at + 8 * i]!))
      vertices[k + 7] = Math.max(0, gap - wide)
    }
  }
}

let held: { key: string; slow: number } = { key: '', slow: 1 }
/** How many times longer the water takes over rock than through the air, at a
 * plain flow. It follows the shape of the rock alone, so a pulse in the falls
 * never changes how long the falls take. */
export function slideSlow(s: Settings) {
  if (!slides(s)) return 1
  const key = slideShape(s)
  if (held.key !== key) {
    const flow = new SlideFlow(slideFront(s))
    flow.solve(usual)
    held = { key, slow: flow.seconds / Math.sqrt(2 * 6.4 / G) }
  }
  return held.slow
}
