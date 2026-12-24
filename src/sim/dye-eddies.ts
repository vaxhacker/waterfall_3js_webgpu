import type { CascadeTransit } from './cascade'
import { dyeCurrent } from './dye-current'
import type { DyeFlow, DyePoint } from './dye-flow'
import type { Settings } from './settings'

// Shear at the foot of the falls rolls the edges of each filament into small
// eddies. Hang them on the landed sections, which already carry the current,
// so that held prints, links and undo need no extra state.
export const dyeEddyLimit = 144
const stride = 4
const share = 0.32
const taper = 16

/** A fixed random number for one section. Its source phase never changes. */
function chance(mark: number, n: number) {
  const x = Math.sin(mark * 127.1 + n * 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** The bounds, then xz, inverse squared radius and turn in radians for each eddy. */
export function dyeEddies(
  s: Settings,
  flow: DyeFlow,
  transit: CascadeTransit,
  time: number,
  active = true,
  out = new Float32Array(stride * (dyeEddyLimit + 1)),
) {
  out.fill(0)
  if (!active || !s.dyeEnabled || !s.dyeCurls || !flow.rows.length) return out
  const water = dyeCurrent(s, transit, time)
  const a = water.land(-0.5), b = water.land(0.5)
  const lx = b.x - a.x, lz = b.z - a.z
  const line = Math.max(1e-6, lx * lx + lz * lz)
  /** Metres from the line where the falls land. */
  const travelled = ({ x, z }: DyePoint) => {
    const t = Math.max(0, Math.min(1, ((x - a.x) * lx + (z - a.z) * lz) / line))
    return Math.hypot(x - a.x - t * lx, z - a.z - t * lz)
  }
  let count = 0, x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  const add = (x: number, z: number, mark: number, edge: number, distance: number) => {
    const size = chance(mark, edge + 17)
    // Eddies are born small, then spread and wind up as they drift away.
    const radius = (0.09 + 0.25 * size * size) * (0.55 + 0.75 * (1 - Math.exp(-distance / 1.3)))
    const wound = 1 - Math.exp(-distance / 0.55)
    const spent = 1 - Math.max(0, Math.min(1, (distance - 8) / 5))
    const last = Math.min(1, (dyeEddyLimit - count) / taper)
    // Opposite edges roll in opposite directions. Between them, either way.
    const spin = edge === 0 ? -1 : edge === 3 ? 1 : chance(mark, edge + 31) < 0.5 ? -1 : 1
    const turn = spin * (3.4 + 3.2 * chance(mark, edge + 43)) * wound * spent * last * s.dyeCurls / 100
    if (Math.abs(turn) < 0.01) return
    const i = stride * ++count
    out[i] = x
    out[i + 1] = z
    out[i + 2] = 1 / (radius * radius)
    out[i + 3] = turn
    x0 = Math.min(x0, x - radius)
    z0 = Math.min(z0, z - radius)
    x1 = Math.max(x1, x + radius)
    z1 = Math.max(z1, z + radius)
  }
  // Newest first. The oldest fade before they run out of room.
  for (let n = flow.rows.length - 1; n >= 0 && count < dyeEddyLimit; n--) {
    const row = flow.rows[n]!
    const [p, q, r] = row.points
    if (p.stage !== 1 || q.stage !== 1 || r.stage !== 1) continue
    // The three pigments land apart. Count from the last, or eddies would
    // appear already wound up beside the ones that landed first.
    const distance = Math.min(travelled(p), travelled(q), travelled(r))
    const reach = 0.55 * row.radius
    const beyond = (from: DyePoint, to: DyePoint) => {
      const length = Math.max(0.05, Math.hypot(to.x - from.x, to.z - from.z))
      return { x: to.x + reach * (to.x - from.x) / length, z: to.z + reach * (to.z - from.z) / length }
    }
    for (let edge = 0; edge < 4 && count < dyeEddyLimit; edge++) {
      if (chance(row.mark, edge) > share) continue
      const at = edge === 0 ? beyond(q, p) : edge === 3 ? beyond(q, r)
        : edge === 1 ? { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 } : { x: (q.x + r.x) / 2, z: (q.z + r.z) / 2 }
      add(at.x, at.z, row.mark, edge, distance)
    }
  }
  if (count) out.set([x0, z0, x1, z1])
  return out
}
