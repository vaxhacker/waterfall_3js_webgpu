import { hasGorge, lowerDrop } from '@waterfallsim/studio/scene/basalt-gorge'
import { packRock, rockLedges, rockNoise, rockOut, rockRows, rockVectors, type RockProfile } from '@waterfallsim/studio/scene/rock-profile'
import { slideFront, slideShape, slides, slideTop } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// Water running down the front of rock-profile.ts, in lanes from the lip to the
// pool. slide.wgsl draws a mesh from the table, so both hold the same path.
export const slideLanes = 49
export const maxRows = 168
const heads = 4, profileAt = 4 * heads, laneAt = profileAt + 4 * rockVectors
export const lanesAt = laneAt
export const landingsAt = laneAt + 8 * slideLanes * maxRows
/** Lanes that may leave the others. */
const strays = 6
/** Places where water lands on stone and throws spray: up to four a lane. */
export const maxLandings = 4 * slideLanes
export const slideFloats = landingsAt + 4 * maxLandings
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
  /** The row where the bed of the river turns over the lip. */
  lip: number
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
  /** The part of that half width which only much water reaches. */
  fan: Float32Array
  /** Half the width that the stone in the front keeps free of water. */
  dry: Float32Array
}

/** The ledge above the stone in the front, or -1. */
const bossLedge = (p: RockProfile) => p.boss ? rockLedges(p, p.x + p.boss.across).findLastIndex((ledge) => ledge.y > p.boss!.y) : -1

let sampled: { key: string; bed: Bed } | undefined
/** The renderer and the clock ask for the same stone one after the other. */
function sampleBed(p: RockProfile) {
  const key = packRock(p).join()
  if (sampled?.key !== key) sampled = { key, bed: measureBed(p) }
  return sampled.bed
}
/** Rows for the water and for the stone below it. Both take the same, or the
 * flat triangles of one would cut through the other. The water ends at `wet`. */
export function slideRows(p: RockProfile) {
  // Fewer, longer rows for a long slide, so that the table keeps its size.
  for (let cell = .055; ; cell *= 1.06) {
    const rows = rockRows(p, cell)
    let wet = rows.count
    while (wet > 2 && rows.height(wet - 2, p.x) < -.35) wet--
    if (wet <= maxRows) return { rows, wet }
  }
}
function measureBed(p: RockProfile): Bed {
  const { rows, wet: count } = slideRows(p), columns = 129, reach = p.half + .2, left = p.x - reach, step = 2 * reach / (columns - 1)
  const y = new Float32Array(count * columns), z = new Float32Array(count * columns)
  for (let c = 0; c < columns; c++) {
    const column = rows.column(left + c * step)
    for (let r = 0, k = c; r < count; r++, k += columns) {
      y[k] = column.height(r)
      // The flow samples at the stored float32 height, the stone at full precision.
      z[k] = column.out(y[k]!)
    }
  }
  const middle = new Float32Array(count), half = new Float32Array(count), level = new Float32Array(count), fan = new Float32Array(count), dry = new Float32Array(count)
  const parted = bossLedge(p), stone = p.boss
  for (let r = 0; r < count; r++) {
    const { step: i, out, below } = rows.place(r), s = p.steps[i]!, above = p.steps[Math.max(0, i - 1)]!
    // The water heads for the notch as soon as it reaches the ledge.
    const share = Math.min(1, 1.6 * out)
    middle[r] = p.x + mix(above.middle, s.middle, share)
    half[r] = mix(above.half * (i ? above.flare : 1), s.half * mix(1, s.flare, below), share)
    fan[r] = s.half * Math.max(0, s.flare - 1) * below * share
    // It parts before the stone and closes again below it, never quite.
    if (stone && i === parted) dry[r] = .68 * stone.size * smooth(.1, .8, out) * mix(1, .1, smooth(.2, 1, below))
    else if (stone && i === parted + 1) dry[r] = .068 * stone.size * (1 - smooth(0, .5, out))
    const c = columns >> 1, next = Math.min(count - 1, r + 1), here = Math.max(0, next - 1)
    const dy = y[here * columns + c]! - y[next * columns + c]!, dz = z[next * columns + c]! - z[here * columns + c]!
    level[r] = smooth(.55, .9, dz / Math.max(1e-4, Math.hypot(dy, dz)))
  }
  // A shallow face can stay almost level all the way to the pool.
  // Time it from the end of the first rounded edge, even on smooth stone.
  let lip = Math.max(1, level.findIndex((v, r) => r > 1 && v < .5))
  if (p.top < slideTop) {
    lip = 1
    while (lip < count - 2 && rows.place(lip).out < 1) lip++
  }
  return { p, rows: count, lip, columns, left, step, y, z, middle, half, level, fan, dry }
}

/** One lane of water on its way down. */
interface Lane {
  /** Place across the falls, -1 to 1, that the lane keeps in every notch. */
  share: number
  /** 1 when it runs down beside the notch. */
  beside: number
  /** The side on which it passes the stone, -1 or 1. */
  hand: number
  x: number
  /** Speed across. */
  w: number
  /** Speed along the stone, or down and out while the lane is in the air. */
  v: number
  air: boolean
  vy: number
  vz: number
  z: number
  /** Discharge for each metre of lip, in m² a second. */
  q: number
  time: number
  foam: number
}
/** The stone under a lane between two rows. */
interface Stretch { stone: number; next: number; down: number; out: number; length: number; steep: number; level: number }

/** Pull of the stone on a skin of water that has only just left it, outward
 * speed first. Slow water follows an edge that fast water leaves. */
// Each extra 5 cm of separation divides the pull by e. The .6 m/s floor on outward
// speed keeps the force finite even as the lane turns back.
const cling = (out: number, off: number) => 14 * Math.exp(-Math.max(0, off) / .05) / Math.max(.6, out)

/** Through the air. Returns the speed into the stone when it is caught. */
function fly(l: Lane, on: Stretch, dt: number) {
  l.vy += G * dt
  l.vz -= cling(l.vz, l.z - on.stone) * dt
  l.z += l.vz * dt
  l.foam = Math.min(1, l.foam + 1.1 * dt)
  if (l.z > on.next) return 0
  const along = Math.max(0, (l.vy * on.down + l.vz * on.out) / on.length)
  // Along and normal speeds form a right triangle for a forward landing. A
  // backward component gets no credit along the surface, so then the whole speed
  // counts towards the impact.
  const into = Math.sqrt(Math.max(0, l.vy ** 2 + l.vz ** 2 - along ** 2))
  l.air = false
  l.v = Math.max(.55, .72 * along + .1 * into)
  l.foam = Math.min(1, .35 + .2 * into)
  return into
}
/** Over the stone: down its slope, against the friction of a thin film. */
function run(l: Lane, on: Stretch, dt: number, rough: number) {
  // For discharge per metre q = depth × v, v³/q is v²/depth, an acceleration. On
  // level rock with x = drag × length / v², the next v² is the old v² times (1 −
  // x)/(1 + x) before the .2 floor.
  const drag = friction * l.v ** 3 / l.q
  l.v = Math.sqrt(Math.max(.2, l.v * l.v + 2 * on.length * (G * on.steep - drag / (1 + drag * on.length / (l.v * l.v)))))
  // Air gets in where fast water crosses beds, and leaves on a ledge.
  const torn = Math.min(1, smooth(1.6, 4.2, l.v) * (.35 + rough) * (.4 + .6 * on.steep))
  l.foam += (torn - l.foam) * (1 - Math.exp(-dt * (torn > l.foam ? 3.2 : 1.5)))
}

/** How far the water has parted over a width that belongs to nobody. The same
 * numbers are in slide-water.wgsl. */
const opened = (width: number) => smooth(.06, .26, width)

/** Neighbouring lanes hold on to each other. Without this, one that leaves the
 * stone a row before the next one folds the sheet between them. Lanes that have
 * parted do not. The lane before a gap has its thickness below zero. */
function knit(out: Float32Array, depth: Float32Array, rows: number, gaps: readonly number[]) {
  const row = new Float32Array(slideLanes), last = slideLanes - 1, apart = new Float32Array(slideLanes + 1)
  for (let r = 0; r < rows; r++) {
    const line = laneAt + 8 * r * slideLanes
    for (const i of gaps) {
      apart[i] = opened(out[line + 8 * i]! - out[line + 8 * (i - 1)]!)
      out[line + 8 * (i - 1) + 5]! *= -1
    }
    for (const [part, times] of [[0, 2], [2, 7], [3, 2], [6, 2], [7, 2]] as const) for (let n = 0; n < times; n++) {
      for (let i = 0; i < slideLanes; i++) row[i] = out[line + 8 * i + part]!
      for (let i = 1; i < last; i++)
        out[line + 8 * i + part] = row[i]! + ((row[i - 1]! - row[i]!) * (1 - apart[i]!) + (row[i + 1]! - row[i]!) * (1 - apart[i + 1]!)) / 4
    }
    for (let n = 0, at = r * slideLanes; n < 7; n++) {
      for (let i = 0; i < slideLanes; i++) row[i] = depth[at + i]!
      for (let i = 1; i < last; i++)
        depth[at + i] = row[i]! + ((row[i - 1]! - row[i]!) * (1 - apart[i]!) + (row[i + 1]! - row[i]!) * (1 - apart[i + 1]!)) / 4
    }
  }
  // Where a gap closes, a neighbour that came down sooner may not turn time back.
  for (let k = laneAt + 3; k < laneAt + 8 * (rows - 1) * slideLanes; k += 8)
    out[k + 8 * slideLanes] = Math.max(out[k + 8 * slideLanes]!, out[k]! + 1e-4)
  // Air comes into the water, and leaves it, over a hand's breadth.
  for (let i = 0; i < slideLanes; i++) for (const part of [6, 7]) for (let n = 0; n < 3; n++) {
    let above = out[laneAt + 8 * i + part]!
    for (let r = 1; r < rows - 1; r++) {
      const at = laneAt + 8 * (r * slideLanes + i) + part, here = out[at]!
      out[at] = (above + 2 * here + out[at + 8 * slideLanes]!) / 4
      above = here
    }
  }
}

/** March every lane from the lip to the pool, row by row. Returns how often
 * one of them landed, and the lanes that have a gap before them. */
function march(bed: Bed, flow: number, out: Float32Array, depth: Float32Array) {
  const { p, rows, columns, left, step, y, z } = bed, first = p.steps[0]!, last = slideLanes - 1
  const wide = 2 * first.half / last
  const feed = unit * Math.min(4, flow / usual) / Math.sqrt(Math.max(.3, first.half / 1.95))
  // Which side the stray lanes take, and how far off they keep at each row.
  const astray = p.steps.length > 1 && first.half > 1.2 ? rockNoise(.5, 31.5, p.seed) > .5 ? 1 : -1 : 0
  const apart = (r: number) => .16 + .34 * rockNoise(.03 * r, 33.5, p.seed)
  const parted = Math.max(0, bed.dry.findIndex((v) => v > 0)), parting = bed.middle[parted]!, widest = bed.half[parted]!
  const lanes = Array.from({ length: slideLanes }, (_, i): Lane => {
    // Deeper and shallower places in the bed above the lip, and thin sides.
    const share = 2 * i / last - 1
    const bar = .4 * rockNoise(2.3 * share + 9, 2.5, p.seed) + .35 * rockNoise(6 * share, 7.5, p.seed) + .25 * rockNoise(15 * share, 4.5, p.seed)
    const side = Math.abs(share) + .3 * (rockNoise(5 * share, 11.5, p.seed) - .5)
    // A few lanes at one side miss the notch and run over the shoulder beside it.
    const beside = astray && share * astray > 1 - 2 * strays / last ? 1 : 0
    const q = feed * (beside ? .7 : (.06 + 1.75 * smooth(.3, .7, bar)) * (1 - .8 * smooth(.6, 1, side)))
    return { share, beside, hand: parting + share * widest < p.x + (p.boss?.across ?? 0) ? -1 : 1, x: p.x + first.middle + share * first.half + beside * astray * apart(0), w: 0, v: 1.1, air: false, vy: 0, vz: 0, z: 0, q: Math.max(1e-4, q), time: 0, foam: 0 }
  })
  const at = (field: Float32Array, r: number, x: number) => {
    const u = Math.min(columns - 1.001, Math.max(0, (x - left) / step)), c = Math.floor(u), k = r * columns + c
    return mix(field[k]!, field[k + 1]!, u - c)
  }
  const gaps = lanes.flatMap((l, i) => i && (l.beside !== lanes[i - 1]!.beside || p.boss && l.hand !== lanes[i - 1]!.hand) ? [i] : [])
  const between = (i: number) => lanes[Math.min(last, Math.max(1, i))]!.x - lanes[Math.min(last, Math.max(1, i)) - 1]!.x
  // The width a lane has to itself. A gap beside it is not its own.
  const spacing = (i: number) => {
    const a = gaps.includes(i) ? 0 : 1, b = gaps.includes(i + 1) ? 0 : 1
    return Math.max(.1 * wide, (a * between(i) + b * between(i + 1)) / Math.max(1, a + b))
  }
  // Water thins out toward its sides and toward a gap, over a hand or two.
  const sides = [0, ...gaps, slideLanes]
  const rim = (i: number) => {
    const k = sides.findIndex((g) => g > i), a = sides[k - 1]!, b = sides[k]! - 1, x = lanes[i]!.x
    const over = Math.min(.26, .55 * (lanes[b]!.x - lanes[a]!.x)) + 1e-6
    const thin = (g: number, away: number) =>
      1 - (g > 0 && g < slideLanes ? opened(between(g)) : 1) * (1 - smooth(-.05, 1, away / over))
    return thin(sides[k - 1]!, x - lanes[a]!.x) * thin(sides[k]!, lanes[b]!.x - x)
  }
  // How far a parcel would clear the stone one row on.
  const clears = (l: Lane, r: number, on: Stretch) => {
    const here = at(y, r + 1, l.x), drop = Math.max(0, here - at(y, r + 2, l.x)), fall = l.v * on.steep
    // With down positive, drop = fall × t + G t²/2. The positive root gives the
    // time to the next row. The pull stays at its takeoff value for that hop.
    const t = (Math.sqrt(fall * fall + 2 * G * drop) - fall) / G, throw_ = l.v * on.out / on.length
    return on.next + (throw_ - .5 * cling(throw_, 0) * t) * t - at(z, r + 2, l.x)
  }
  // Little water stays a thread where much of it spreads into a fan.
  const thin = 1 - smooth(.5, 9, flow)
  // Where a lane wants to be: its share of the notch, but beside the stone.
  const target = (l: Lane, r: number) => {
    const h = bed.half[r]! - thin * bed.fan[r]!, m = bed.middle[r]!, x = m + l.share * h + l.beside * astray * apart(r), dry = bed.dry[r]!
    if (!dry || l.beside) return x
    const stone = p.x + p.boss!.across, room = Math.max(.05, h + l.hand * (m - stone))
    return stone + l.hand * (dry + Math.max(0, l.hand * (x - stone)) * Math.max(.2, 1 - dry / room))
  }
  const deep = new Float32Array(slideLanes), after = new Float32Array(slideLanes), before = new Float32Array(slideLanes), rough = p.beds / .24 + .18
  let landed = 0
  out.fill(0, landingsAt)
  for (let r = 0; r < rows; r++) {
    lanes.forEach((l, i) => { deep[i] = l.q * wide / (spacing(i) * l.v) * rim(i) })
    lanes.forEach((l, i) => {
      const top = at(y, r, l.x), stone = at(z, r, l.x)
      out.set([
        l.x, top, l.air ? Math.max(0, l.z - stone) : 0, l.time,
        l.air ? Math.hypot(l.vy, l.vz) : l.v, deep[i]!, l.foam, Number(l.air),
      ], laneAt + 8 * (r * slideLanes + i))
      depth[r * slideLanes + i] = l.air ? Math.max(l.z, stone) : stone
      if (r === rows - 1) return
      const next = at(z, r + 1, l.x), foot = at(y, r + 1, l.x), down = Math.max(0, top - foot), length = Math.max(1e-4, Math.hypot(down, next - stone))
      const on: Stretch = { stone, next, down, out: next - stone, length, steep: down / length, level: bed.level[r]! }
      const dt = l.air ? (Math.sqrt(l.vy * l.vy + 2 * G * down) - l.vy) / G : length / l.v
      if (l.air) {
        const into = fly(l, on, dt)
        if (into > .7 && foot > -.05 && landed < maxLandings) out.set([r + 1, i, into, l.q / feed], landingsAt + 4 * landed++)
      } else {
        run(l, on, dt, rough)
        // Across: off whatever stands out, and from thick water to thin.
        const across = (at(z, r, l.x + .06) - at(z, r, l.x - .06)) / .12, lean = -on.out / Math.max(1e-3, down)
        const slope = G * lean * across / (1 + across * across + lean * lean)
        const push = -G * (1 - on.steep) * (deep[Math.min(last, i + 1)]! - deep[Math.max(0, i - 1)]!) / (2 * spacing(i))
        l.w = (l.w + dt * Math.max(-9, Math.min(9, slope + push))) * Math.exp(-dt * (1.2 + 2.5 * on.level))
        if (r > 2 && r + 2 < rows && clears(l, r, on) > .006 + .02 * on.level) {
          Object.assign(l, { air: true, z: next, vy: l.v * on.steep, vz: l.v * on.out / length })
        }
      }
      l.time += dt
      // The notch of the next face draws the water in, soonest on a ledge.
      const goal = target(l, r + 1), drift = l.x + l.w * dt
      const x = l.air ? drift : mix(drift, goal, 1 - Math.exp(-length / mix(bed.dry[r + 1]! ? .6 : .9, bed.dry[r + 1]! ? .2 : .38, on.level)))
      if (!l.air) l.w = mix(l.w, Math.max(-2.5, Math.min(2.5, (x - l.x) / Math.max(1e-3, dt))), .5)
      l.x = x
    })
    // Water has a width. Lanes that crowd push each other to both sides alike.
    for (let i = 0, from = -Infinity, to = Infinity; i < slideLanes; i++) {
      from = Math.max(lanes[i]!.x, from + .3 * wide)
      to = Math.min(lanes[last - i]!.x, to - .3 * wide)
      after[i] = from
      before[last - i] = to
    }
    lanes.forEach((l, i) => { l.x = (after[i]! + before[i]!) / 2 })
  }
  return { landed, gaps }
}

/** The table for one scene, and what the pool and the clock need of it. */
export class SlideFlow {
  readonly data = new Float32Array(slideFloats)
  /** Where each lane is in z. Beside a row the stone may jump back by the depth
   * of an overhang, so a place in the air counts from here, not from the stone. */
  readonly depth = new Float32Array(maxRows * slideLanes)
  /** Middle, z and half width of the foot at the pool, and the speed there. */
  readonly foot = { x: 0, z: 0, half: 1, speed: 0 }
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
    const { data, depth } = this, bed = this.bed!, { rows } = bed
    const { landed, gaps } = march(bed, Math.max(.05, flow), data, depth)
    this.rows = rows
    knit(data, depth, rows, gaps)
    this.seat(data, depth)
    // Every lane ends at its own time. The strip of discharge is as long as the
    // mean one, so times are shares of the lane's own.
    let time = 0, much = 0, end = rows - 1
    while (end > 1 && data[laneAt + 8 * (end * slideLanes + (slideLanes >> 1)) + 1]! < 0) end--
    let x = 0, z = 0, speed = 0
    // Times count from the lip, so they are below zero on the river's bed.
    const share = Array.from({ length: slideLanes }, (_, i) => {
      const k = laneAt + 8 * (end * slideLanes + i), left = data[laneAt + 8 * (bed.lip * slideLanes + i) + 3]!, t = data[k + 3]! - left, q = data[k + 4]! * Math.abs(data[k + 5]!)
      time += t * q
      much += q
      x += data[k]! * q
      speed += data[k + 4]! * q
      z += (rockOut(bed.p, data[k]!, data[k + 1]!) + data[k + 2]!) * q
      for (let r = 0; r < rows; r++) {
        const at = laneAt + 8 * (r * slideLanes + i) + 3
        data[at] = (data[at]! - left) / t
      }
      return { x: data[k]!, q }
    })
    // A stray thread at one side makes the foot no wider.
    const inner = share.filter(({ q }) => q > .35 * much / slideLanes)
    const half = (inner.at(-1)!.x - inner[0]!.x) / 2
    this.seconds = time / much
    Object.assign(this.foot, { x: x / much, z: z / much, half, speed: speed / much })
    // The lanes before a gap, where the mesh needs more columns. 99 is none.
    data.set([flow, landed, (gaps[0] ?? 100) - 1, (gaps[1] ?? 100) - 1], 8)
    data.set([rows, slideLanes, this.seconds, end, this.foot.x, this.foot.z, this.foot.half, bed.p.steps.length], 0)
  }
  /** Put lanes that moved aside back on the rows of the stone, and those in the
   * air where they fly. */
  seat(data: Float32Array, depth: Float32Array) {
    const { p, rows, columns, left, step, y } = this.bed!
    for (let r = 0, k = laneAt; r < rows; r++) for (let i = 0; i < slideLanes; i++, k += 8) {
      const u = Math.min(columns - 1.001, Math.max(0, (data[k]! - left) / step)), c = Math.floor(u), at = r * columns + c
      const height = mix(y[at]!, y[at + 1]!, u - c), off = data[k + 2]!, aloft = smooth(0, .04, off)
      data[k + 1] = height
      if (aloft) data[k + 2] = Math.max(0, mix(off, depth[r * slideLanes + i]! - rockOut(p, data[k]!, height), aloft))
    }
  }
  /** Where a table has the lanes of the row that passes just above a place on the stone. */
  private rowAt(x: number, height: number) {
    const { y, columns, left, step, rows } = this.bed!, c = Math.min(columns - 1, Math.max(0, Math.round((x - left) / step)))
    let a = 0, b = rows - 1
    while (b - a > 1) {
      const m = (a + b) >> 1
      if (y[m * columns + c]! > height) a = m
      else b = m
    }
    return laneAt + 8 * a * slideLanes
  }
  /** Whether the water of a table runs over this place of the rock. */
  covers(data: Float32Array, { x, y, z }: { x: number; y: number; z: number }) {
    const { p } = this.bed!
    // A ledge is nearly level, so a little higher or lower the stone is far away.
    const near = [y - .1, y, y + .1].map((height) => rockOut(p, x, height))
    if (y > p.top || z < Math.min(...near) - .3 || z > Math.max(...near) + .3) return false
    const at = this.rowAt(x, y)
    let i = 0
    while (i < slideLanes - 2 && data[at + 8 * (i + 1)]! < x) i++
    const a = data[at + 8 * i]!, b = data[at + 8 * (i + 1)]!
    // The lane before a gap has its thickness below zero.
    return x >= a && x <= b && (data[at + 8 * i + 5]! >= 0 || opened(b - a) < .5)
  }
  /** The distance of each vertex of the stone from the water, in metres. The
   * wet stone beside a slide is wider below a place where water lands. */
  away(vertices: Float32Array) {
    const { data } = this, out = new Float32Array(vertices.length / 8)
    for (let k = 0; k < vertices.length; k += 8) {
      const x = vertices[k]!, at = this.rowAt(x, vertices[k + 1]!)
      let i = 0, j = slideLanes - 1
      while (j - i > 1) {
        const m = (i + j) >> 1
        if (data[at + 8 * m]! > x) j = m
        else i = m
      }
      const gap = Math.min(Math.abs(x - data[at + 8 * i]!), Math.abs(x - data[at + 8 * j]!))
      const wide = Math.max(.05, .6 * (data[at + 8 * j]! - data[at + 8 * i]!))
      out[k / 8] = Math.max(0, gap - wide)
    }
    return out
  }
}

const still = { slow: 1, x: 0, z: 0, half: 1, speed: Math.sqrt(2 * 6.4 * G) }
type Course = typeof still & { flow?: SlideFlow }
// A morph runs two rocks at once, and a preview may show a third.
const courses = new Map<string, Course>()
/** The plain flow of this rock: how many times longer its water takes than
 * through the air, and where it enters the pool. Both follow the shape of the
 * rock alone, so a pulse in the falls never moves them. */
export function slideCourse(s: Settings): Course {
  const key = slideShape(s)
  if (!key) return still
  let course = courses.get(key)
  if (!course) {
    const flow = new SlideFlow(slideFront(s))
    flow.solve(usual)
    course = { slow: flow.seconds / Math.sqrt(2 * 6.4 / G), ...flow.foot, flow }
    if (courses.size > 3) courses.delete(courses.keys().next().value!)
    courses.set(key, course)
  }
  return course
}
/** The path of the water at a place across the falls, -1/2 to 1/2, and a share
 * of its time to the pool, with the stone behind it and its speed there. For
 * drawings of the falls. */
export function slidePath(s: Settings) {
  const { data, profile, rows } = slideCourse(s).flow!
  return (across: number, t: number) => {
    const u = Math.min(slideLanes - 1.001, Math.max(0, (across + .5) * (slideLanes - 1))), i = Math.floor(u), k = laneAt + 8 * i
    const at = (r: number, part: number) => mix(data[k + 8 * r * slideLanes + part]!, data[k + 8 * (r * slideLanes + 1) + part]!, u - i)
    let a = 0, b = rows - 1
    while (b - a > 1) {
      const m = (a + b) >> 1
      if (at(m, 3) > t) b = m
      else a = m
    }
    const f = Math.min(1, Math.max(0, (t - at(a, 3)) / Math.max(1e-6, at(b, 3) - at(a, 3))))
    const x = mix(at(a, 0), at(b, 0), f), y = mix(at(a, 1), at(b, 1), f)
    const stone = rockOut(profile, x, y)
    return { x, y, z: stone + mix(at(a, 2), at(b, 2), f), stone, speed: mix(at(a, 4), at(b, 4), f) }
  }
}
/** How hard the falls strike the pool next to a free fall from the same lip. In
 * a gorge only the lower fall does. */
export const slideBlow = (s: Settings) => slides(s) ? Math.min(1, slideCourse(s).speed / still.speed)
  : hasGorge(s) ? Math.sqrt(lowerDrop / 6.48) : 1
export const slideSlow = (s: Settings) => slides(s) ? slideCourse(s).slow : 1
/** Where the pool takes the water, in the terms of landingShape: the band that
 * landing.wgsl draws, with no throw beyond it. */
export const slideLanding = (s: Settings) => {
  const { z, half } = slideCourse(s)
  return [half, 0, 0, (z + 3.17) / 3.02, 1, 0, Math.min(s.impactWidth, .8 * s.impactWidth + .1), 0] as const
}
