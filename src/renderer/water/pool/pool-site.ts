import { excavated } from '../../../simulation/buildings/halls/liminal'
import { poolAxis, poolHead, resortPlan } from '../../../simulation/buildings/resort/resort'
import type { Settings } from '../../../simulation/settings/settings'
import { masonry, type Point, type Triangle } from '../../buildings/architecture'

// The same plan clears the visible banks, the contact raster and the
// planting sites. Keep a gallery's side aisles and rear passages clear only
// when fitting the room into the banks. A pool still owns its own deck.
export function poolSite(s: Settings) {
  const pool = s.resortEnabled ? resortPlan(s) : undefined
  if (excavated(s)) {
    const width = s.hallWidth + 2.5 + s.hallLength * s.hallAisles + 0.14
    const start = poolHead - Math.max(3.2, s.hallPassages * s.hallLength + 0.14)
    const end = poolHead + s.hallLength * s.hallBays + 0.85
    return { pool, width, start, end }
  }
  if (!pool) return null
  const rear = s.riverEnabled || s.region === 'Power station' || pool.channel ? 0.05
    : pool.indoor || s.resortWeir <= pool.edge ? 1.16 : 2.49
  return { pool, width: pool.half + pool.deck, start: poolHead - rear, end: pool.end + pool.apron }
}
export type PoolSite = NonNullable<ReturnType<typeof poolSite>>

// Test an upper bound on radial noise, tilt, shear and bank widening
// before tessellating a whole rock under the floor.
export function buriedBank(
  site: PoolSite, x: number, z: number, rx: number, ry: number, rz: number,
  tilt: number, scale: (z: number) => number,
) {
  const depth = 1.24 * (rz + rx * 0.09)
  if (z - depth < site.start || z + depth > site.end) return false
  const half = 1.12 * (rx + Math.abs(tilt) * ry)
  const spread = Math.max(scale(z - depth), scale(z + depth))
  return (x - half) * spread > poolAxis - site.width && (x + half) * spread < poolAxis + site.width
}

// Compress just the crossing shoulder and preserve its relief. Leave
// points more than two metres away untouched. Cull mostly buried stones
// with very little exposed flank.
export function fitBank(site: PoolSite, points: Point[], count: number, scale: (z: number) => number) {
  let left = Infinity, right = -Infinity, rear = Infinity, front = -Infinity
  for (let i = 0; i < count; i++) {
    const p = points[i]
    if (!p) return false
    const x = p[0] * scale(p[2]) - poolAxis
    left = Math.min(left, x)
    right = Math.max(right, x)
    rear = Math.min(rear, p[2])
    front = Math.max(front, p[2])
  }
  if (left >= site.width || right <= -site.width || rear >= site.end || front <= site.start) return true
  const side = Math.max(right, -left) - site.width
  const back = site.start - rear
  const run = front - site.end
  const reach = Math.max(side, back, run)
  const lateral = reach === side
  const size = lateral ? right - left : front - rear
  if (reach < Math.min(1.65, Math.max(0.18, size * 0.44))) return false
  const sign = lateral ? right > -left ? 1 : -1 : reach === back ? -1 : 1
  const limit = lateral ? poolAxis + sign * site.width : sign < 0 ? site.start : site.end
  const band = Math.min(reach, 2)
  const ratio = band / (band + size - reach)
  for (let i = 0; i < count; i++) {
    const point = points[i]
    if (!point) return false
    const spread = lateral ? scale(point[2]) : 1
    const axis = lateral ? 0 : 2
    const distance = (point[axis] * spread - limit) * sign
    if (distance >= band) continue
    point[axis] = (limit + sign * (band + (distance - band) * ratio)) / spread
  }
  return true
}

// Close the water grid around the new basin. The terrace tucks under
// the coping so a sub-cell gap cannot leave a second shoreline behind it.
// A deliberately submerged gallery deck can still flood to its outer wall.
export function poolGround(s: Settings, tri: Triangle) {
  const pool = s.resortEnabled ? resortPlan(s) : undefined
  const wing = 2.5 + s.hallAisles * s.hallLength
  const gallery = !pool || pool.indoor
  // Below-water platforms still belong to the room, even with a
  // smaller pool inside. Stop the dry surround at the outer columns.
  const through = gallery && s.hallDeck <= 0
  const width = pool && !through ? pool.half : s.hallWidth + wing
  const end = pool && !through ? pool.end : poolHead + s.hallBays * s.hallLength
  const top = Math.max(0.02, gallery ? s.hallDeck - 0.04 : pool.edge - 0.09)
  const finish = gallery ? 101 : 116
  const { block } = masonry(tri)
  const reach = Math.max(64, s.basin + 2, end + 1)
  const slab = (x: number, z: number, w: number, d: number) =>
    block(x, (top - 9) / 2, z, w, top + 9, d, finish, true)
  // Set the inner faces just behind the lining to avoid coplanar walls.
  const inset = 0.005
  const back = poolHead - inset
  const front = end + inset
  slab(poolAxis, (back - reach) / 2, reach * 2, reach + back)
  slab(poolAxis, (front + reach) / 2, reach * 2, reach - front)
  for (const side of [-1, 1]) {
    slab(poolAxis + side * (reach + width + inset) / 2, (front + back) / 2,
      reach - width - inset, front - back + 0.04)
  }
}
