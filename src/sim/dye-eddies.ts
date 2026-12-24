import type { CascadeTransit } from './cascade'
import { dyeCurrent } from './dye-current'
import type { DyeFlow, DyePoint } from './dye-flow'
import type { Settings } from './settings'

// A thick stream folds as it lands and the edges of its colors roll up.
// Hang both marks on the landed sections, which already carry the current,
// so that held prints, links and undo need no extra state.
export const dyeEddyLimit = 240
/** Numbers for each eddy: xz, radius, turn, then stretch, axis and two spare. */
export const dyeEddyStride = 8
const share = 0.44
const folds = 0.5
// The splash itself is crowded with tiny marks that melt within this many metres.
const crumbs = 2
const melt = 1.5
// They have their own places, so that they never push a far eddy out.
const crumbLimit = 72

/** A fixed random number for one section. Its source phase never changes. */
function chance(mark: number, n: number) {
  const x = Math.sin(mark * 127.1 + n * 311.7) * 43758.5453
  return x - Math.floor(x)
}

interface Eddy { x: number; z: number; radius: number; turn: number; stretch: number; axis: number; born: number }

/** The bounds and amount, then the eddies from large to small. */
export function dyeEddies(
  s: Settings,
  flow: DyeFlow,
  transit: CascadeTransit,
  time: number,
  active = true,
  out = new Float32Array(dyeEddyStride * (dyeEddyLimit + 1)),
) {
  out.fill(0)
  if (!active || !s.dyeEnabled || !s.dyeCurls || !flow.rows.length) return out
  const amount = s.dyeCurls / 100
  out[4] = amount
  const water = dyeCurrent(s, transit, time)
  const a = water.land(-0.5), b = water.land(0.5)
  const lx = b.x - a.x, lz = b.z - a.z
  const line = Math.max(1e-6, lx * lx + lz * lz)
  /** Metres from the line where the falls land. */
  const travelled = ({ x, z }: DyePoint) => {
    const t = Math.max(0, Math.min(1, ((x - a.x) * lx + (z - a.z) * lz) / line))
    return Math.hypot(x - a.x - t * lx, z - a.z - t * lz)
  }
  const eddies: Eddy[] = []
  let loose = 0, others = 0
  const add = (x: number, z: number, mark: number, edge: number, distance: number, tiny = false) => {
    // Many small marks and a few large ones. Count falls as radius squared.
    const size = chance(mark, edge + 17)
    const born = tiny ? 0.045 + 0.04 * size : 0.075 / (1 - 0.76 * size)
    // Folds belong between the colors. The free outer edges curl.
    const fold = edge % 4 % 3 > 0 && chance(mark, edge + 53) < folds
    // Let go of the farthest ones by closing them, never by turning them back.
    const room = Math.min(1, tiny ? (crumbLimit - loose++) / 24 : (dyeEddyLimit - crumbLimit - others++) / 40)
    const left = tiny ? Math.min(1, (melt - distance) / 0.6) : 1
    const radius = born * (0.75 + 0.4 * Math.sqrt(Math.min(1, distance / 1.6))) * Math.max(0, room * Math.sqrt(Math.max(0, left)))
    if (radius < 0.008) return
    // Small ones wind up within a hand of the splash, large ones on the way.
    const wound = distance / (distance + Math.max(0.1, 14 * born * born))
    // Opposite edges roll in opposite directions. Between them, either way.
    const side = edge % 4
    const spin = side === 0 ? -1 : side === 3 ? 1 : chance(mark, edge + 31) < 0.5 ? -1 : 1
    const large = Math.min(1, born / 0.2)
    const reach = fold ? 2.6 + 1.6 * chance(mark, edge + 43) : 3.6 + 4.4 * large + 1.2 * chance(mark, edge + 43)
    const turn = spin * reach * wound * amount
    if (Math.abs(turn) < 0.01) return
    eddies.push({
      x, z, radius, turn, born,
      stretch: fold ? 1.3 + 0.4 * chance(mark, edge + 61) : 1 + 0.15 * chance(mark, edge + 61),
      axis: Math.PI / 2 + 1.9 * (chance(mark, edge + 71) - 0.5),
    })
  }
  for (let n = flow.rows.length - 1; n >= 0 && others < dyeEddyLimit - crumbLimit; n--) {
    const row = flow.rows[n]!
    const [p, q, r] = row.points
    if (p.stage !== 1 || q.stage !== 1 || r.stage !== 1) continue
    // The three pigments land apart. Count from the last, or eddies would
    // appear already wound up beside the ones that landed first.
    const distance = Math.min(travelled(p), travelled(q), travelled(r))
    const reach = 0.72 * row.radius
    const beyond = (from: DyePoint, to: DyePoint) => {
      const length = Math.max(0.05, Math.hypot(to.x - from.x, to.z - from.z))
      return { x: to.x + reach * (to.x - from.x) / length, z: to.z + reach * (to.z - from.z) / length }
    }
    const border = (edge: number) => edge === 0 ? beyond(q, p) : edge === 3 ? beyond(q, r)
      : edge === 1 ? { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 } : { x: (q.x + r.x) / 2, z: (q.z + r.z) / 2 }
    // Number the crumbs from 4 on, so that each has its own chances.
    const marks = distance < melt ? 4 * (1 + crumbs) : 4
    for (let edge = 0; edge < marks; edge++) {
      if (chance(row.mark, edge) > share) continue
      const at = border(edge % 4), wide = edge < 4 ? 0.1 : 0.22
      add(at.x + wide * (chance(row.mark, edge + 83) - 0.5), at.z + wide * (chance(row.mark, edge + 97) - 0.5),
        row.mark, edge, distance, edge > 3)
    }
  }
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  // Unwind the large ones first. In the other order the small ones turn to lace.
  eddies.sort((a, b) => b.born - a.born)
  for (const [n, e] of eddies.entries()) {
    const i = dyeEddyStride * (n + 1), wide = e.radius * e.stretch
    out.set([e.x, e.z, e.radius, e.turn, e.stretch, e.axis], i)
    x0 = Math.min(x0, e.x - wide)
    z0 = Math.min(z0, e.z - wide)
    x1 = Math.max(x1, e.x + wide)
    z1 = Math.max(z1, e.z + wide)
  }
  if (eddies.length) out.set([x0, z0, x1, z1])
  return out
}
