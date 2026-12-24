import type { CascadeTransit } from './cascade'
import { dyeCurrent } from './dye-current'
import type { DyeFlow, DyePoint } from './dye-flow'
import type { Settings } from './settings'

// A thick stream folds as it lands and the edges of its colors roll up.
// Hang both marks on the landed sections, which already carry the current,
// so that held prints, links and undo need no extra state.
/** Room in each of the two lists: the eddies that cross the pool, and the splash. */
export const dyeEddyLimit = 240
/** Numbers for each eddy: xz, radius, turn, then stretch, axis and two spare. */
export const dyeEddyStride = 8
/** Each list starts with its bounds. */
export const dyeEddyList = dyeEddyStride * (dyeEddyLimit + 1)
/** A square map of each list, so that a pixel tries only the eddies near it. */
export const dyeGridSide = 16
/** Places in one cell. A fuller cell starts with -1 and its pixels try every eddy. */
export const dyeGridDepth = 32
// Pairs of splash eddies that a landed section can send out.
const pairs = 7

/** A fixed random number for one section. Its source phase never changes. */
function chance(mark: number, n: number) {
  const x = Math.sin(mark * 127.1 + n * 311.7) * 43758.5453
  return x - Math.floor(x)
}
const sat = (x: number) => Math.max(0, Math.min(1, x))

interface Eddy { x: number; z: number; radius: number; turn: number; stretch: number; axis: number; born: number }

/** The bounds, then the eddies from large to small. Large ones unwind
 * first. In the other order the small ones turn to lace. */
function write(eddies: Eddy[], out: Float32Array, from: number) {
  if (!eddies.length) return
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  eddies.sort((a, b) => b.born - a.born)
  for (const [n, e] of eddies.entries()) {
    const wide = e.radius * e.stretch
    out.set([e.x, e.z, e.radius, e.turn, e.stretch, e.axis], from + dyeEddyStride * (n + 1))
    x0 = Math.min(x0, e.x - wide)
    z0 = Math.min(z0, e.z - wide)
    x1 = Math.max(x1, e.x + wide)
    z1 = Math.max(z1, e.z + wide)
  }
  out.set([x0, z0, x1, z1], from)
}

/** Two lists, one after the other: the pool, then the splash. */
export function dyeEddies(
  s: Settings,
  flow: DyeFlow,
  transit: CascadeTransit,
  time: number,
  active = true,
  out = new Float32Array(2 * dyeEddyList),
) {
  out.fill(0)
  if (!active || !s.dyeEnabled || !s.dyeCurls || !flow.rows.length) return out
  const winding = (s.dyeCurls / 100) * s.dyeCurlTurns
  const water = dyeCurrent(s, transit, time)
  const a = water.land(-0.5), b = water.land(0.5)
  const lx = b.x - a.x, lz = b.z - a.z
  const line = Math.max(1e-6, lx * lx + lz * lz)
  const along = (x: number, z: number) => sat(((x - a.x) * lx + (z - a.z) * lz) / line)
  /** Metres from where the falls land. Close in, follow the swing of the
   * cord, or dye that lands ahead of the line would arrive already wound up. */
  const travelled = ({ x, z }: DyePoint) => {
    const from = (dx: number, dz: number) => {
      const t = along(x - dx, z - dz)
      return Math.hypot(x - dx - a.x - t * lx, z - dz - a.z - t * lz)
    }
    const far = from(0, 0)
    if (!s.dyeFoot || far > 0.6) return far
    let foot = water.swing(along(x, z) - 0.5)
    for (let n = 0; n < 3; n++) foot = water.swing(along(x - foot.x, z - foot.z) - 0.5)
    return from(foot.x, foot.z) + (far - from(foot.x, foot.z)) * (far / 0.6) ** 2
  }
  const pool: Eddy[] = [], splash: Eddy[] = []
  let rolled = 0, thrown = 0

  const roll = (x: number, z: number, mark: number, edge: number, distance: number) => {
    // Many small marks and a few large ones. Count falls as radius squared.
    const born = (s.dyeCurlSize * 0.075) / (1 - 0.76 * chance(mark, edge + 17))
    // Folds belong between the colors. The free outer edges curl.
    const fold = edge % 3 > 0 && chance(mark, edge + 53) < s.dyeFolds / 100
    // Let go of the farthest ones by closing them, never by turning them back.
    const room = sat((dyeEddyLimit - rolled++) / 40) * Math.sqrt(sat((s.dyeCurlReach - distance) / (0.3 * s.dyeCurlReach)))
    const radius = born * (0.75 + 0.4 * Math.sqrt(Math.min(1, distance / 1.6))) * room
    if (radius < 0.008) return
    // Small ones wind up within a hand of the splash, large ones on the way.
    const wound = distance / (distance + s.dyeCurlStart * Math.max(0.1, 14 * born * born))
    // Opposite edges roll in opposite directions. Between them, either way.
    const spin = edge === 0 ? -1 : edge === 3 ? 1 : chance(mark, edge + 31) < 0.5 ? -1 : 1
    const reach = fold ? 2.6 + 1.6 * chance(mark, edge + 43) : 3.6 + 4.4 * Math.min(1, born / 0.2) + 1.2 * chance(mark, edge + 43)
    const turn = spin * reach * wound * winding
    if (Math.abs(turn) < 0.01) return
    pool.push({
      x, z, radius, turn, born,
      stretch: fold ? 1.3 + 0.4 * chance(mark, edge + 61) : 1 + 0.15 * chance(mark, edge + 61),
      axis: Math.PI / 2 + 1.9 * (chance(mark, edge + 71) - 0.5),
    })
  }

  // The stream pushes in and the pool rolls up around it. Two eddies side
  // by side that turn against each other carry dye out between them.
  const ahead = { x: -lz / Math.sqrt(line), z: lx / Math.sqrt(line) }
  const burst = (from: DyePoint, to: DyePoint, u: number, lean: number, mark: number, n: number) => {
    // Most die young, so that the splash thins out instead of ending in a line.
    const life = s.dyeSplashReach * (0.3 + 0.7 * chance(mark, n + 17))
    const distance = Math.min(travelled(from), travelled(to))
    if (distance >= life) return
    const born = s.dyeSplashSize * (0.6 + 1.1 * chance(mark, n + 1) ** 2)
    const left = Math.sqrt(sat((life - distance) / (0.45 * life)))
    // They open under the cord, then swell a little as they leave.
    const open = sat(distance / 0.07)
    // Out from the middle: the ones at the sides leave sideways, into clear liquid.
    const fan = 1.3 * lean + 1.4 * (chance(mark, n + 2) - 0.5)
    const c = Math.cos(fan), d = Math.sin(fan)
    const out = { x: c * ahead.x - d * ahead.z, z: d * ahead.x + c * ahead.z }
    const push = s.dyeThrow * (0.4 + 0.9 * chance(mark, n + 3)) * -Math.expm1(-distance / 0.3)
    const x = from.x + u * (to.x - from.x) + push * out.x
    const z = from.z + u * (to.z - from.z) + push * out.z
    const wound = distance / (distance + s.dyeCurlStart * 0.07)
    const paired = chance(mark, n + 4) < s.dyePairs / 100
    for (const side of [1, -1]) {
      const room = sat((dyeEddyLimit - thrown++) / 48)
      const own = born * (0.85 + 0.3 * chance(mark, n + 6 + side))
      const radius = own * open * left * room * (0.8 + 0.35 * Math.sqrt(Math.min(1, distance)))
      if (radius < 0.006) continue
      const reach = (3 + 2.2 * chance(mark, n + 9 + side)) * wound * winding
      const apart = paired ? 0.72 * own : 2.2 * own
      const spin = paired ? -side : chance(mark, n + 12 + side) < 0.5 ? -1 : 1
      splash.push({
        x: x - side * apart * out.z, z: z + side * apart * out.x,
        radius, turn: spin * reach, born: own,
        stretch: 1 + 0.3 * chance(mark, n + 15 + side), axis: Math.atan2(out.z, out.x),
      })
    }
  }

  for (let n = flow.rows.length - 1; n >= 0; n--) {
    if (rolled >= dyeEddyLimit && thrown >= dyeEddyLimit) break
    const row = flow.rows[n]!
    const [p, q, r] = row.points
    for (let k = 0; k < pairs && thrown < dyeEddyLimit; k++) {
      const i = 200 + 20 * k
      if (chance(row.mark, i) * 100 >= s.dyeSplash) continue
      const u = 2 * chance(row.mark, i + 19), first = u < 1
      const from = first ? p : q, to = first ? q : r
      // The outermost dye reaches a little beyond its line.
      if (from.stage === 1 && to.stage === 1) burst(from, to, 1.3 * (u % 1) - (first ? 0.3 : 0), 1 - u, row.mark, i)
    }
    if (p.stage !== 1 || q.stage !== 1 || r.stage !== 1 || rolled >= dyeEddyLimit) continue
    // The three pigments land apart. Count from the last, or eddies would
    // appear already wound up beside the ones that landed first.
    const distance = Math.min(travelled(p), travelled(q), travelled(r))
    if (distance >= s.dyeCurlReach) continue
    const reach = 0.72 * row.radius
    const beyond = (from: DyePoint, to: DyePoint) => {
      const length = Math.max(0.05, Math.hypot(to.x - from.x, to.z - from.z))
      return { x: to.x + reach * (to.x - from.x) / length, z: to.z + reach * (to.z - from.z) / length }
    }
    for (let edge = 0; edge < 4 && rolled < dyeEddyLimit; edge++) {
      if (chance(row.mark, edge) * 100 >= s.dyeCurlCount) continue
      const at = edge === 0 ? beyond(q, p) : edge === 3 ? beyond(q, r)
        : edge === 1 ? { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 } : { x: (q.x + r.x) / 2, z: (q.z + r.z) / 2 }
      roll(at.x + 0.1 * (chance(row.mark, edge + 83) - 0.5), at.z + 0.1 * (chance(row.mark, edge + 97) - 0.5), row.mark, edge, distance)
    }
  }
  write(pool, out, 0)
  write(splash, out, dyeEddyList)
  return out
}

/** Fill the map of one list: for each cell, the numbers of the eddies that reach it, in order. */
export function dyeGrid(data: Float32Array, from: number, box: ArrayLike<number>, out: Float32Array) {
  out.fill(0)
  const n = dyeGridSide
  const [x0, z0, x1, z1] = [box[0]!, box[1]!, box[2]!, box[3]!]
  const w = (x1 - x0) / n, h = (z1 - z0) / n
  if (!(w > 0) || !(h > 0)) return out
  const cell = (x: number) => Math.max(0, Math.min(n - 1, Math.floor(x)))
  for (let e = 1; e <= dyeEddyLimit; e++) {
    const i = from + dyeEddyStride * e
    const x = data[i]!, z = data[i + 1]!
    if (!data[i + 2]) break
    // A little wider than drawn, for what half floats round off.
    const r = data[i + 2]! * data[i + 4]! * 1.002 + 0.01
    for (let b = cell((z - r - z0) / h), last = cell((z + r - z0) / h); b <= last; b++) {
      for (let a = cell((x - r - x0) / w), end = cell((x + r - x0) / w); a <= end; a++) {
        const dx = x - Math.max(x0 + a * w, Math.min(x0 + (a + 1) * w, x))
        const dz = z - Math.max(z0 + b * h, Math.min(z0 + (b + 1) * h, z))
        if (dx * dx + dz * dz > r * r) continue
        const at = dyeGridDepth * (b * n + a)
        if (out[at]! < 0) continue
        let k = 0
        while (k < dyeGridDepth && out[at + k]) k++
        if (k < dyeGridDepth) out[at + k] = e
        else out[at] = -1
      }
    }
  }
  return out
}
