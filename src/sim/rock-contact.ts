import type { CascadeTransit } from './cascade'
import { sheetWind } from './decompression'
import { designerUniforms } from './designer'
import { designSurface, smooth } from './designer-flow'
import { riverFlow } from './discharge'
import { shareOf } from './liquid-mix'
import { jetReach } from './nappe'
import type { Settings } from './settings'
import type { PlacedRock } from './placed-rock'
import { FACE, faceHeight, pitch, type Terrain } from './terrain'
import { transportWeight } from './transit-tube'

export const contactLanes = 33
const near = .5, rows = 46, from = .2, step = (1 - from) / rows
// The main outlet in landing.wgsl: its center, brink height and depth.
export const outlet = { x: -.72, brink: 6.48, z: -3.26 } as const
const lanesAt = 4, runsAt = lanesAt + contactLanes * 4, drapeAt = runsAt + contactLanes * 4, placedAt = drapeAt + FACE * FACE
// A placed rock: its center and size, where the water strikes it and its top,
// then how much lands across it.
const wetBins = 16
const mix = (a: number, b: number, f: number) => a + (b - a) * f

const strikeCount = 8
export const noStrikes = new Float32Array(strikeCount * 4)

/** The part that needs no terrain. Hard floors keep their own field where the
 * contact would go, and the famous falls have paths of their own. */
export function canStrikeRock(s: Settings) {
  return s.rockSpray > 0 && !s.hardFloor && s.space === 'Gorge' && s.pattern === 'None' &&
    !s.riverEnabled && s.region !== 'Power station' && s.fallDirection > 0 &&
    !['Horseshoe', 'Victoria', 'Multnomah', 'Latourell'].includes(s.waterfallShape)
}

/** Where the mean path of the main curtain first meets rock, lane by lane.
 * Depends only on settings, terrain and the discharge on its way down, so a
 * saved scene strikes the same stones every time. rock-spray.wgsl reads `data`. */
export class RockContact {
  /** A header, two vectors a lane, the smoothed rock that water
   * lies on, then the placed rock. */
  readonly data = new Float32Array(placedAt + 8 + wetBins)
  /** Flight fraction at contact, share of the lane that lands, normal x and z. */
  readonly lanes = this.data.subarray(lanesAt, runsAt)
  /** Extra reach over the rock before the pool, whether it can carry water,
   * whether the water ends on a shelf, and whether the rock is
   * a placed one. */
  readonly runs = this.data.subarray(runsAt, drapeAt)
  readonly placed = this.data.subarray(placedAt)
  /** Where a lane's water comes down across the pool after a placed rock.
   * For the drawing alone. */
  readonly lands = new Float32Array(contactLanes)
  readonly drape = this.data.subarray(drapeAt, placedAt)
  /** The falls in eighths: where each lands in the pool after a placed rock,
   * and the share of it that rock takes. The banks' own rocks add none. */
  readonly strikes = new Float32Array(strikeCount * 4)
  private readonly shares = new Float32Array(strikeCount)
  active = false
  /** Counts geometry changes. Spray strength alone only changes the first float. */
  revision = 0
  private readonly inputs = new Float64Array(44)
  private face: Float32Array | undefined
  private found = false

  update(s: Settings, terrain: Terrain, transit: CascadeTransit) {
    const { face } = terrain
    if (!face || !canStrikeRock(s)) {
      this.active = false
      return
    }
    this.data[0] = s.rockSpray
    if (this.changed(s, face, transit)) {
      this.revision++
      this.found = this.find(s, terrain, face, transit)
    }
    for (let i = 0; i < strikeCount; i++) this.strikes[4 * i + 2] = this.shares[i]! * Math.min(1, s.rockSpray)
    this.active = this.found
  }

  private changed(s: Settings, face: Float32Array, transit: CascadeTransit) {
    const now = [
      s.lip, s.fallSpread, s.fallFlare, s.fallDelay, s.freeze, sheetWind(s), jetReach(s), riverFlow(s),
      shareOf(s, 'Water'), transportWeight(s), ...designerUniforms(s), ...transit.profile.subarray(1),
    ]
    let same = face === this.face
    if (!same) {
      this.face = face
      smoothRock(face, this.drape)
    }
    for (let i = 0; i < now.length; i++) {
      if (this.inputs[i] === now[i]) continue
      this.inputs[i] = now[i]!
      same = false
    }
    return !same
  }

  private find(s: Settings, terrain: Terrain, face: Float32Array, transit: CascadeTransit) {
    const { lanes, runs } = this
    lanes.fill(0)
    runs.fill(0)
    this.strikes.fill(0)
    this.shares.fill(0)
    for (let i = 1; i < runs.length; i += 4) runs[i] = 1
    this.placed.fill(0)
    const liquid = Math.min(1, shareOf(s, 'Water')) * (1 - smooth(.04, .94, s.freeze / 100))
    if (!liquid) return false
    // A pulse gates the stream, but its wet route follows the average flow.
    const surface = designSurface(steady(s), 0, transit)
    const stations = Array.from({ length: rows + 1 }, (_, row) => surface.station(from + row * step))
    let found = false
    const owned: Landing[] = []
    for (let lane = 0; lane < contactLanes; lane++) {
      const path = surface.filament(lane / (contactLanes - 1) - .5), k = lane * 4
      let px = 0, py = 0, pz = 0, clear = false, hit = 0, deepest = 0, climb = 0, brow = 0
      // Two rows at a time while no rock is near, then back one and on by ones.
      for (let row = 0, stride = 1; row <= rows; row += stride) {
        const at = path(stations[row]!)
        const t = from + row * step, x = outlet.x + at.x, y = outlet.brink * (1 - t * t), z = outlet.z + at.z + .09 * liquid
        const depth = faceHeight(face, x, z - y) - y
        if (stride > 1 && depth > -near) {
          row -= stride
          stride = 1
          continue
        }
        stride = clear && depth < -near && row < rows - 1 ? 2 : 1
        if (hit) {
          deepest = Math.max(deepest, depth)
          climb = Math.max(climb, y + depth - brow)
        } else if (clear && depth >= 0) {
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
        px = x
        py = y
        pz = z
      }
      if (!hit) continue
      // Stone that rises far above the contact is a wall beside the water,
      // not a landing.
      // The author's rock stands in the water, which parts around its face.
      const at = path(surface.station(hit)), x = outlet.x + at.x, z = outlet.z + at.z + .09 * liquid
      const rock = terrain.placed
      const own = rock && Math.hypot(x - rock.x, brow - rock.y, z - rock.z) < 1.35 * rock.size
      const carry = own ? 1 : 1 - smooth(.25, .5, climb)
      const cover = liquid * smooth(.1, .4, brow) * smooth(.005, .08, deepest) * carry
      lanes[k] = hit
      lanes[k + 1] = cover
      runs[k] = runoff(this.drape, terrain, px, pz)
      runs[k + 1] = carry
      if (cover) found = true
      if (own && cover) {
        // Water near a shoulder leaves by it. The rest runs over the crown.
        const { left, right } = rock, mid = .5 * (left + right), half = .5 * (right - left)
        const shed = smooth(.3, .85, Math.min(1, Math.abs(x - mid) / half)), side = x < mid ? -1 : 1
        runs[k + 3] = 1
        owned.push({ lane, x, y: brow, z, foot: pz, land: mix(mid + 1.15 * (x - mid), mid + side * (half + .12), shed) })
      }
    }
    this.levelRuns()
    if (owned.length) this.wet(terrain.placed!, owned)
    this.land(owned)
    return found
  }

  private wet(rock: PlacedRock, owned: readonly Landing[]) {
    const { placed, lanes } = this
    let x = 0, y = 0, z = 0, sum = 0
    for (const at of owned) {
      const w = lanes[4 * at.lane + 1]!
      x += w * at.x
      y = Math.max(y, at.y)
      z += w * at.z
      sum += w
      for (let i = 0; i < wetBins; i++) {
        const far = Math.abs(rock.x + rock.size * 1.25 * (2 * i / (wetBins - 1) - 1) - at.x)
        placed[8 + i] = Math.max(placed[8 + i]!, w * smooth(.3, .1, far))
      }
    }
    placed.set([rock.x, rock.y, rock.z, rock.size, x / sum, y, z / sum, rock.top])
  }

  private land(owned: readonly Landing[]) {
    const { lanes, runs, strikes, shares } = this
    for (const { lane, foot, land } of owned) {
      this.lands[lane] = land
      const i = Math.floor(lane * strikeCount / contactLanes), k = 4 * lane
      const w = lanes[k + 1]! * strikeCount / contactLanes
      shares[i]! += w
      strikes[4 * i]! += w * land
      strikes[4 * i + 1]! += w * (foot + runs[k]!)
    }
    for (let i = 0; i < strikeCount; i++) {
      if (!shares[i]) continue
      strikes[4 * i]! /= shares[i]!
      strikes[4 * i + 1]! /= shares[i]!
    }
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

interface Landing { lane: number; x: number; y: number; z: number; foot: number; land: number }

// Live settings read through a prototype, which a spread would lose.
export const steady = (s: Settings): Settings =>
  Object.assign(Object.create(s) as Settings, { pulse: 0, fallFlutter: 0, laminarRipple: 0 })

/** How far past its free landing the water must slide to reach the pool, or
 * -1 if it ends on a shelf. The fine grid stops short of the front banks. */
function runoff(rock: Float32Array, terrain: Terrain, x: number, d: number) {
  for (let run = 0; run <= 2.4; run += .05)
    if (faceHeight(rock, x, d + run) <= 0 && terrain.at(x, d + run) <= 0) return run
  return -1
}

/** Water bridges the cracks and rounds the edges of the rock below it. Raise
 * each cell to its highest neighbor, then blur twice: smooth, and never far
 * under a ridge between two cells. Off a bulge it falls straight down instead
 * of following the stone back underneath. A plumb line drops one cell a cell. */
function smoothRock(face: Float32Array, out: Float32Array) {
  const n = FACE
  let a = new Float32Array(face.length), b = new Float32Array(face.length)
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
