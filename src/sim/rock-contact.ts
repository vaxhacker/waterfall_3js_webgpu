import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { channelFor, leaveAt } from '@waterfallsim/studio/scene/boulder-runoff'
import { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { sheetWind } from '@waterfallsim/studio/scene/decompression'
import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { designSurface, smooth } from '@waterfallsim/studio/scene/designer-flow'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { jetReach } from '@waterfallsim/studio/scene/nappe'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { edgeAt, rockLimit, type PlacedRock } from '@waterfallsim/studio/scene/placed-rocks'
import { FACE, faceHeight, pitch, type Terrain } from '@waterfallsim/studio/scene/terrain'
import { transportWeight } from '@waterfallsim/studio/scene/transit-tube'

export const contactLanes = 33
const near = .5, rows = 46, from = .2, step = (1 - from) / rows
// The main outlet in landing.wgsl: its center, brink height and depth.
export const outlet = { x: -.72, brink: 6.48, z: -3.26 } as const
const lanesAt = 4, runsAt = lanesAt + contactLanes * 4, drapeAt = runsAt + contactLanes * 4, placedAt = drapeAt + FACE * FACE
// Each placed rock, in fours: center and size; where the water strikes it and
// its top; left, right, half depth and the drop onto it; how much it gets
// and the drift, spread and lip that shape its outflow;
// what lands across it and its crown, in sixteenths; then the water that
// leaves it, sixteen columns of start and sixteen of end. rock-water.wgsl
// reads the same numbers.
const bins = 16
const wetAt = 16, crownAt = wetAt + bins, startAt = crownAt + bins, endAt = startAt + 4 * bins
export const rockStride = endAt + 4 * bins
// Leave room for runoff beyond either shoulder.
const beside = .16
const mix = (a: number, b: number, f: number) => a + (b - a) * f

const strikeCount = 8
/** Liquids that run off a rock like water. The thick ones and the metals have falls of their own. */
const runny = ['Water', 'Methane', 'Blood', 'Kool-Aid', 'Sewage', 'Toxic waste'] as const
export const noStrikes = new Float32Array(strikeCount * 4)

/** The part that needs no terrain. Hard floors keep their own field where the
 * contact would go, and the famous falls have paths of their own. */
export function canStrikeRock(s: Settings) {
  return !hasGorge(s) && !slides(s) && !s.hardFloor && s.space === 'Gorge' && s.pattern === 'None' && s.fallDirection > 0 &&
    !['Horseshoe', 'Victoria', 'Multnomah', 'Latourell'].includes(s.waterfallShape)
}

/** All that a contact depends on besides the land. */
const waterIn = (s: Settings, transit: CascadeTransit, level: number) => [
  level, s.lip, s.fallSpread, s.fallFlare, s.fallDelay, s.freeze, sheetWind(s), jetReach(s), riverFlow(s),
  ...runny.map((name) => shareOf(s, name)), transportWeight(s), ...designerUniforms(s), ...transit.profile.subarray(1),
]

// A scene that waits asks every frame, and so do the blends on the way to it.
const answers = new WeakMap<Terrain, Map<string, boolean>>()
const average = new CascadeTransit()
let asked: RockContact | undefined
/** Whether the falls land on rock at their average flow. */
export function strikesRock(s: Settings, terrain: Terrain) {
  if (!canStrikeRock(s)) return false
  const known = answers.get(terrain) ?? new Map<string, boolean>()
  answers.set(terrain, known)
  average.profile.fill(riverFlow(s))
  const key = [s.rockSpray > 0, !!s.routes.fallDirection, ...waterIn(s, average, 0)].join()
  let strikes = known.get(key)
  if (strikes === undefined) {
    asked ??= new RockContact()
    asked.update(s, terrain, average)
    strikes = asked.active
    // A dial that moves asks something new every time.
    if (known.size > 15) known.clear()
    known.set(key, strikes)
  }
  return strikes
}

/** Where the mean path of the main curtain first meets rock, lane by lane.
 * The banks' own rock always stops the water. Placed rocks wait for Rock spray.
 * Depends only on settings, terrain and the discharge on its way down, so a
 * saved scene strikes the same stones every time. rock-spray.wgsl reads `data`. */
export class RockContact {
  /** A header, two vectors a lane, the smoothed rock that water
   * lies on, then the placed rocks. */
  readonly data = new Float32Array(placedAt + rockLimit * rockStride)
  /** Flight fraction at contact, share of the lane that lands, normal x and z. */
  readonly lanes = this.data.subarray(lanesAt, runsAt)
  /** Extra reach over the rock before the pool, how far it lifts the water,
   * whether the water ends on a shelf (above 1 the earlier it does), and
   * whether the rock is a placed one. */
  readonly runs = this.data.subarray(runsAt, drapeAt)
  /** The free path of each lane, row by row: across, z-y. */
  private readonly tracks = new Float32Array(contactLanes * (rows + 1) * 2)
  readonly placed = this.data.subarray(placedAt)
  readonly drape = this.data.subarray(drapeAt, placedAt)
  /** The falls in eighths: where each lands in the pool after the placed rocks,
   * and the share of it they take. The banks' own rocks add none. */
  readonly strikes = new Float32Array(strikeCount * 4)
  private readonly shares = new Float32Array(strikeCount)
  active = false
  /** Counts geometry changes. Spray strength alone only changes the first float. */
  revision = 0
  private readonly inputs = new Float64Array(44 + runny.length)
  private face: Float32Array | undefined
  private rocks: readonly PlacedRock[] | undefined
  private found = false
  /** Some of it lands high enough to show without Rock spray. */
  private high = false

  /** `level` is how far the pool stands above its normal height. The falls end
   * on it, so a boulder in risen water is struck later or not at all. */
  update(s: Settings, terrain: Terrain, transit: CascadeTransit, level = 0) {
    // Some worlds keep no ledges of their own, but placed rocks need none.
    const rocks = s.rockSpray > 0 ? terrain.rocks : undefined
    const face = terrain.face ?? (rocks ? noLedges : undefined)
    if (!face || !canStrikeRock(s)) {
      this.active = false
      return
    }
    this.data[0] = s.rockSpray
    // A centimeter of water moves the contact by less than one shows.
    const stage = Math.round(level * 100) / 100
    if (this.changed(s, face, transit, rocks, stage)) {
      this.revision++
      this.found = this.find(s, terrain, face, rocks, transit, stage)
    }
    for (let i = 0; i < strikeCount; i++) this.strikes[4 * i + 2] = this.shares[i]! * Math.min(1, s.rockSpray)
    // A fall that keeps turning round never settles on its banks.
    this.active = s.rockSpray > 0 ? this.found : this.high && !s.routes.fallDirection
  }

  private changed(s: Settings, face: Float32Array, transit: CascadeTransit, rocks: readonly PlacedRock[] | undefined, level: number) {
    const now = waterIn(s, transit, level)
    let same = face === this.face
    if (!same) {
      this.face = face
      smoothRock(face, this.drape)
    }
    if (rocks !== this.rocks) {
      this.rocks = rocks
      same = false
    }
    for (let i = 0; i < now.length; i++) {
      if (this.inputs[i] === now[i]) continue
      this.inputs[i] = now[i]!
      same = false
    }
    return !same
  }

  private find(s: Settings, terrain: Terrain, face: Float32Array, rocks: readonly PlacedRock[] = [], transit: CascadeTransit, level: number) {
    const { lanes, runs } = this
    lanes.fill(0)
    runs.fill(0)
    this.strikes.fill(0)
    this.shares.fill(0)
    for (let i = 1; i < runs.length; i += 4) runs[i] = 1
    this.placed.fill(0)
    this.data[1] = rocks.length
    this.high = false
    const liquid = Math.min(1, runny.reduce((sum, name) => sum + shareOf(s, name), 0)) * (1 - smooth(.04, .94, s.freeze / 100))
    if (!liquid) return false
    // A pulse or a sputter gates the stream, but its wet route follows the average flow.
    const surface = designSurface(steady(s), 0, transit)
    const stations = Array.from({ length: rows + 1 }, (_, row) => surface.station(from + row * step))
    let found = false
    // An upstream river comes over the whole lip, a spring leaves its sides free.
    const wide = s.riverEnabled || s.region === 'Power station' ? 3.9 / 3.63 : 1
    const arrivals = rocks.map((): Arrival[] => [])
    const free: Free[] = []
    for (let lane = 0; lane < contactLanes; lane++) {
      const path = surface.filament(wide * (lane / (contactLanes - 1) - .5)), k = lane * 4
      let px = 0, py = 0, pz = 0, clear = false, hit = 0, deepest = 0, climb = 0, brow = 0
      // Two rows at a time while no rock is near, then back one and on by ones.
      for (let row = 0, stride = 1; row <= rows; row += stride) {
        const at = path(stations[row]!)
        const t = from + row * step, x = outlet.x + at.x, y = heightAt(t, level), z = outlet.z + at.z + .09 * liquid
        const depth = faceHeight(face, x, z - y) - y
        if (stride > 1 && depth > -near) {
          row -= stride
          stride = 1
          continue
        }
        stride = clear && !hit && depth < -near && row < rows - 1 ? 2 : 1
        if (hit) {
          deepest = Math.max(deepest, depth)
          climb = Math.max(climb, y + depth - brow)
        } else if (clear && depth >= 0) {
          // lo stays on the clear side. Seven halvings leave at most .8 / (46 ×
          // 128) ≈ .000136 of a flight between the brackets. This bounds the
          // search on the straight segment. The curved flight between rows is
          // approximated separately.
          let lo = 0, hi = 1
          for (let j = 0; j < 7; j++) {
            const f = .5 * (lo + hi), qy = mix(py, y, f)
            if (faceHeight(face, mix(px, x, f), mix(pz, z, f) - qy) < qy) lo = f
            else hi = f
          }
          hit = t - (1 - lo) * step
          brow = mix(py, y, lo)
          climb = y + depth - brow
          deepest = depth
          this.turn(k, mix(px, x, lo), mix(pz, z, lo) - brow)
        }
        clear = depth < 0
        this.tracks.set([x, z - y], 2 * (lane * (rows + 1) + row))
        px = x
        py = y
        pz = z
      }
      const first = rocks.length ? strikePlaced(rocks, path, stations, liquid, hit || 1, level) : undefined
      if (first) {
        const { rock, t, x, y } = first
        // A crown that goes under gives the falls back to the pool.
        const cover = liquid * smooth(-.02, .06, Math.min(x - rock.left, rock.right - x)) * smooth(0, .08, y - level)
        lanes[k] = t
        lanes[k + 1] = cover
        const slope = (edgeAt(rock, rock.crown, x - .1) - edgeAt(rock, rock.crown, x + .1)) / .2, n = Math.hypot(slope, 1, .45)
        lanes[k + 2] = slope / n
        lanes[k + 3] = .45 / n
        runs[k + 1] = 1
        runs[k + 3] = 1
        if (cover) {
          found = true
          arrivals[rocks.indexOf(rock)]!.push({ lane, x, drop: outlet.brink - y, w: cover })
        }
        continue
      }
      if (!hit) continue
      // Stone that rises far above the contact is a wall beside the water,
      // not a landing.
      const carry = 1 - smooth(.25, .5, climb)
      const cover = liquid * smooth(.1, .4, brow - level) * smooth(.005, .08, deepest) * carry
      lanes[k] = hit
      lanes[k + 1] = cover
      runs[k] = runoff(this.drape, terrain, px, pz, level)
      runs[k + 1] = carry
      if (cover) found = true
      // Without Rock spray the shader leaves out what lands lower than this.
      if (cover && brow > .42) this.high = true
    }
    this.levelRuns()
    this.stopAtRises()
    this.lift()
    this.pass(rocks, arrivals, free, s.lip * .11, level)
    this.land(free)
    return found
  }

  /** Follow the water off each rock, from the highest to the lowest, onto the
   * next one below it or into the pool. */
  private pass(rocks: readonly PlacedRock[], arrivals: readonly Arrival[][], free: Free[], lane: number, level: number) {
    const order = rocks.map((_, i) => i).sort((a, b) => rocks[b]!.top - rocks[a]!.top)
    order.forEach((index, turn) => {
      const rock = rocks[index]!, landed = arrivals[index]!, lower = order.slice(turn + 1)
      const block = this.placed.subarray(index * rockStride, (index + 1) * rockStride)
      const { left, right, crown, under } = rock, mid = .5 * (left + right), half = .5 * (right - left)
      const channel = channelFor(rock.shape, rock.yaw)
      const below = (x: number, from: number) => {
        let next = -1, height = level
        for (const i of lower) {
          const other = rocks[i]!, y = edgeAt(other, other.crown, x)
          if (x > other.left && x < other.right && y < from && y > height) [next, height] = [i, y]
        }
        return { next, height }
      }
      // Rocks that touch hand the water straight on. Anything lower than the
      // crown here can take it, not only what lies clear of the underside.
      const brim = (x: number) => x > left && x < right ? edgeAt(rock, crown, x) : rock.y
      let x = 0, sum = 0, drop = 0
      const span = right - left + 2 * beside, low = left - beside, column = span / (bins - 1)
      for (const at of landed) {
        x += at.w * at.x
        drop += at.w * at.drop
        sum += at.w
        for (let i = 0; i < bins; i++) {
          const far = Math.abs(left + (right - left) * i / (bins - 1) - at.x)
          block[wetAt + i] = Math.max(block[wetAt + i]!, at.w * smooth(.3, .1, far))
        }
        const out = leaveAt(channel, at.x, left, right)
        const u = (out - low) / column, c = Math.min(bins - 2, Math.floor(u)), f = u - c, much = at.w * lane / column
        block[startAt + 4 * c + 2]! += much * (1 - f)
        block[startAt + 4 * c + 6]! += much * f
        const { next, height } = below(out, brim(out)), from = Math.max(height + .1, edgeAt(rock, under, Math.min(right, Math.max(left, out))))
        if (next < 0) free.push({ lane: at.lane, x: out, z: rock.z + .8 * rock.deep, w: at.w })
        else arrivals[next]!.push({ lane: at.lane, x: out, drop: Math.max(.1, from - height), w: at.w })
      }
      for (let c = 0; c < bins; c++) {
        const cx = low + column * c, u = Math.min(1, Math.abs(cx - mid) / half)
        const inside = cx > left && cx < right
        const top = edgeAt(rock, crown, cx), foot = edgeAt(rock, under, cx)
        // From the front face where it turns under, or off the shoulder.
        const y = mix(foot, top, inside ? mix(.1 + .3 * u * u, .84, channel.lip) : .8)
        const front = mix(.3 + .55 * Math.sqrt(1 - u * u), 1.02 - .18 * u * u, channel.lip)
        const z = rock.z + rock.deep * (inside ? front : .3)
        const { next, height } = below(cx, brim(cx))
        block.set([y, z], startAt + 4 * c)
        block.set([next < 0 ? 0 : height, next < 0 ? z + .12 * Math.sqrt(Math.max(0, y - level)) : rocks[next]!.z + .2 * rocks[next]!.deep, +(next >= 0), 0], endAt + 4 * c)
      }
      block.set(crown, crownAt)
      x = sum ? x / sum : rock.x
      block.set([rock.x, rock.y, rock.z, rock.size, x, edgeAt(rock, crown, x), rock.z, rock.top,
        left, right, rock.deep, sum ? drop / sum : 0, Math.min(1, sum * lane / (right - left)), channel.drift, channel.spread, channel.lip])
    })
  }

  /** The crown and outlets of one rock as the shader sees them. Copy on a
   * meter tick only. The next frame can then reuse the entire GPU buffer. */
  waterAt(i: number, strength: number) {
    const base = i * rockStride
    const crown = this.placed.slice(base + wetAt, base + wetAt + bins)
    const outlets = new Float32Array(bins)
    let left = 0, total = 0
    for (let j = 0; j < bins; j++) {
      crown[j]! *= strength
      const flow = this.placed[base + startAt + j * 4 + 2]! * strength
      outlets[j] = flow
      if (j < bins / 2) left += flow
      total += flow
    }
    return { crown, outlets, left: total ? left / total : undefined }
  }

  private land(free: readonly Free[]) {
    const { strikes, shares } = this
    for (const { lane, x, z, w: much } of free) {
      const i = Math.floor(lane * strikeCount / contactLanes), w = much * strikeCount / contactLanes
      shares[i]! += w
      strikes[4 * i]! += w * x
      strikes[4 * i + 1]! += w * z
    }
    for (let i = 0; i < strikeCount; i++) {
      if (!shares[i]) continue
      strikes[4 * i]! /= shares[i]!
      strikes[4 * i + 1]! /= shares[i]!
    }
    // Tells the pool whether there is anything to look for.
    strikes[3] = +(free.length > 0)
  }

  /** A lane that ends on a shelf slides as far as the lanes beside it, and
   * neighbors on one rock keep in step, so the sheet is never sheared. Where a
   * whole rock leads to a shelf, the water stays and soaks away. */
  private levelRuns() {
    const { lanes, runs } = this
    const beside = (lane: number, side: number) => {
      const k = (lane + side) * 4
      return lanes[k] && Math.abs(lanes[k]! - lanes[lane * 4]!) < .09 ? runs[k]! : runs[lane * 4]!
    }
    for (let pass = 0; pass < 5; pass++) {
      const even = Array.from({ length: contactLanes }, (_, i) => {
        const own = runs[i * 4]!, l = beside(i, -1), r = beside(i, 1)
        if (own < 0 || !pass) return Math.max(own, l, r)
        return .25 * (2 * own + (l < 0 ? own : l) + (r < 0 ? own : r))
      })
      even.forEach((run, i) => { runs[i * 4] = run })
    }
    for (let k = 0; k < runs.length; k += 4) {
      runs[k + 2] = +(runs[k]! < 0)
      // Leveling can reach a dry lane beside a wall. Fade its displacement
      // with contact so the curtain never runs out across empty space.
      runs[k] = Math.max(0, runs[k]!) * smooth(0, .5, lanes[k + 1]!)
    }
  }

  /** How far each lane rises with the rock below it. The first lane beside
   * those that land does too, or the rock would show through a gap between them. */
  private lift() {
    const { lanes, runs } = this
    const own = Array.from({ length: contactLanes }, (_, i) =>
      runs[4 * i + 3] ? 0 : runs[4 * i + 1]! * smooth(0, .5, lanes[4 * i + 1]!))
    for (let i = 0; i < contactLanes; i++) {
      const k = 4 * i, next = (own[i - 1] ?? 0) > (own[i + 1] ?? 0) ? i - 1 : i + 1
      const beside = runs[k + 1] === 1 ? own[next] ?? 0 : 0
      if (beside && !lanes[k]) lanes[k] = lanes[4 * next]!
      runs[k + 1] = Math.max(own[i]!, beside)
    }
  }

  /** Water that came down into a dip does not climb the next rock. It ends in
   * the dip, or at a face that rises over the place it struck. */
  private stopAtRises() {
    const { lanes, runs, tracks, drape } = this
    for (let k = 0; k < lanes.length; k += 4) {
      if (!lanes[k + 1] || runs[k + 3]) continue
      const hit = lanes[k]!, first = Math.ceil((hit - from) / step)
      // A sheet that would have to slide far over the rock runs dry on it.
      runs[k + 2] = Math.max(runs[k + 2]!, smooth(1.2, 1.8, runs[k]!) / .6)
      let low = heightAt(hit, 0) + .1, way = 0
      for (let row = first, at = 2 * (k / 4 * (rows + 1) + first); row <= rows; row++, at += 2) {
        const past = (from + row * step - hit) / (1 - hit), top = faceHeight(drape, tracks[at]!, tracks[at + 1]! + runs[k]! * past * past)
        // From a dip above the pool it leaves sideways, so less of it gets there.
        const end = way * (1 - .5 * smooth(.2, .6, low))
        runs[k + 2] = Math.max(runs[k + 2]!, smooth(.1, .25, top - Math.max(0, low)) / Math.max(.15, end))
        if (top > low + .03) continue
        low = Math.min(low, top)
        way = past
      }
    }
  }

  /** The way the rock faces, measured over 20 cm. */
  private turn(k: number, x: number, d: number) {
    const r = .1, { drape } = this
    const nx = (faceHeight(drape, x - r, d) - faceHeight(drape, x + r, d)) / (2 * r)
    const nz = (faceHeight(drape, x, d - r) - faceHeight(drape, x, d + r)) / (2 * r)
    const ny = Math.max(.08, 1 - nz), n = Math.hypot(nx, ny, nz)
    this.lanes[k + 2] = nx / n
    this.lanes[k + 3] = nz / n
  }
}

/** Water on its way onto a placed rock, and past the last one into the pool. */
interface Arrival { lane: number; x: number; drop: number; w: number }
interface Free { lane: number; x: number; z: number; w: number }

/** Height of the falls at a fraction of their flight, as in falls.wgsl. */
// Starting with zero vertical speed, distance fallen grows as time squared. At
// half the flight the stream is still three quarters of the way up from the
// current pool level.
const heightAt = (t: number, level: number) => outlet.brink * (1 - t * t) + level * t * t
const noLedges = new Float32Array(FACE * FACE).fill(-1)
type Surface = ReturnType<typeof designSurface>
/** The first placed rock on a lane's way down, before it meets the banks. */
function strikePlaced(rocks: readonly PlacedRock[], path: ReturnType<Surface['filament']>,
  stations: readonly ReturnType<Surface['station']>[], liquid: number, limit: number, level: number) {
  let px = 0, py = Infinity
  for (let row = 0; row <= rows; row++) {
    const t = from + row * step
    if (t > limit) return
    const at = path(stations[row]!), x = outlet.x + at.x, y = heightAt(t, level), z = outlet.z + at.z + .09 * liquid
    let first: { rock: PlacedRock; t: number; x: number; y: number } | undefined
    for (const rock of rocks) {
      if (x <= rock.left || x >= rock.right || Math.abs(z - rock.z) > rock.deep) continue
      const crown = edgeAt(rock, rock.crown, x), above = py > edgeAt(rock, rock.crown, px)
      if (y > crown || (!above && y < edgeAt(rock, rock.under, x))) continue
      const back = above && py < Infinity ? (crown - y) / (py - y) : 0
      const hit = { rock, t: t - back * step, x: mix(x, px, back), y: above ? crown : y }
      if (!first || hit.y > first.y) first = hit
    }
    if (first) return first
    px = x
    py = y
  }
  return
}

// Live settings read through a prototype, which a spread would lose.
export const steady = (s: Settings): Settings =>
  Object.assign(Object.create(s) as Settings, { pulse: 0, sputter: 0, fallFlutter: 0, laminarRipple: 0 })

/** How far past its free landing the water must slide to reach the pool, or
 * -1 if it ends on a shelf or in front of a higher rock, which it cannot climb.
 * The fine grid stops short of the front banks. */
function runoff(rock: Float32Array, terrain: Terrain, x: number, d: number, level: number) {
  let low = Infinity
  for (let run = 0; run <= 2.4; run += .05) {
    const y = faceHeight(rock, x, d + run)
    if (y <= level && terrain.at(x, d + run) <= level) return run
    low = Math.min(low, y)
    if (y > low + .15) return -1
  }
  return -1
}

/** Water bridges the cracks and rounds the edges of the rock below it. Raise
 * each cell to its highest neighbor, then blur twice: smooth, and never far
 * under a ridge between two cells. Off a bulge it falls straight down instead
 * of following the stone back underneath. A plumb line drops one cell a cell. */
function smoothRock(face: Float32Array, out: Float32Array) {
  const n = FACE
  const a = new Float32Array(face.length), b = new Float32Array(face.length)
  const pass = (from: Float32Array, to: Float32Array, stride: number, f: (l: number, c: number, r: number) => number) => {
    for (let i = 0; i < from.length; i++) {
      const at = stride === 1 ? i % n : Math.floor(i / n)
      const c = from[i]!
      to[i] = f(at ? from[i - stride]! : c, c, at < n - 1 ? from[i + stride]! : c)
    }
  }
  pass(face, a, 1, Math.max)
  pass(a, b, n, Math.max)
  for (let i = n; i < b.length; i++) b[i] = Math.max(b[i]!, b[i - n]! - .96 * pitch)
  for (let i = 0; i < 2; i++) {
    pass(b, a, 1, (l, c, r) => .25 * (l + 2 * c + r))
    pass(a, b, n, (l, c, r) => .25 * (l + 2 * c + r))
  }
  out.set(b)
}
