import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Point } from '@waterfallsim/studio/graphics/architecture'

// The natural bank widens downstream. Buildings, roots and placed scans
// already have world coordinates. Apply the spread only to the bank mesh.
export function bankScale(opening: number, start: number, z: number) {
  return 1 + (opening - 1) * Math.min(1, Math.max(0, (z - start) / 6))
}
export function bankPosition(s: Settings, x: number, z: number) {
  return x * bankScale(s.opening, s.bankStart, z)
}

/** A rectangle in world metres. Width is the distance from the axis to
 * either edge. Touching edges are allowed. */
export interface Footprint {
  readonly axis: number
  readonly width: number
  readonly start: number
  readonly end: number
}

export function overlaps(site: Footprint, left: number, right: number, back: number, front: number) {
  return (
    right > site.axis - site.width && left < site.axis + site.width && front > site.start && back < site.end
  )
}

export function covers(site: Footprint, x: number, z: number, halfWidth = 0, halfDepth = halfWidth) {
  return overlaps(site, x - halfWidth, x + halfWidth, z - halfDepth, z + halfDepth)
}

// Test an upper bound on radial noise, tilt, shear and bank widening
// before tessellating a whole rock under the floor.
export function buriedBank(
  site: Footprint,
  x: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  tilt: number,
  scale: (z: number) => number,
) {
  const depth = 1.24 * (rz + rx * 0.09)
  if (z - depth < site.start || z + depth > site.end) return false
  const half = 1.12 * (rx + Math.abs(tilt) * ry)
  const spread = Math.max(scale(z - depth), scale(z + depth))
  return (x - half) * spread > site.axis - site.width && (x + half) * spread < site.axis + site.width
}

// Compress just the crossing shoulder and preserve its relief. Leave
// points more than two metres away untouched. Cull mostly buried stones
// with very little exposed flank.
export function fitBank(
  sites: readonly Footprint[],
  points: Point[],
  count: number,
  scale: (z: number) => number,
) {
  let left = Infinity,
    right = -Infinity,
    rear = Infinity,
    front = -Infinity
  for (let i = 0; i < count; i++) {
    const p = points[i]
    if (!p) return false
    const x = p[0] * scale(p[2])
    left = Math.min(left, x)
    right = Math.max(right, x)
    rear = Math.min(rear, p[2])
    front = Math.max(front, p[2])
  }
  // The common case needs just one pass over the vertices, however
  // many bays the building has. Only a crossing stone changes bounds.
  for (const [i, site] of sites.entries()) {
    if (!overlaps(site, left, right, rear, front)) continue
    const low = left - site.axis,
      high = right - site.axis
    const side = Math.max(high, -low) - site.width
    const back = site.start - rear
    const run = front - site.end
    const reach = Math.max(side, back, run)
    const lateral = reach === side
    const size = lateral ? right - left : front - rear
    if (reach < Math.min(1.65, Math.max(0.18, size * 0.44))) return false
    const sign = lateral ? (high > -low ? 1 : -1) : reach === back ? -1 : 1
    const limit = lateral ? site.axis + sign * site.width : sign < 0 ? site.start : site.end
    const band = Math.min(reach, 2)
    const ratio = band / (band + size - reach)
    left = rear = Infinity
    right = front = -Infinity
    for (let j = 0; j < count; j++) {
      const point = points[j]
      if (!point) return false
      const spread = lateral ? scale(point[2]) : 1
      const axis = lateral ? 0 : 2
      const distance = (point[axis] * spread - limit) * sign
      if (distance < band) point[axis] = (limit + sign * (band + (distance - band) * ratio)) / spread
      const x = point[0] * scale(point[2])
      left = Math.min(left, x)
      right = Math.max(right, x)
      rear = Math.min(rear, point[2])
      front = Math.max(front, point[2])
    }
    // A second squeeze can send the rock back into the first pier.
    // Drop a trapped stone instead of alternating between the two.
    for (let j = 0; j < i; j++) {
      const earlier = sites[j]
      if (earlier && overlaps(earlier, left + 1e-6, right - 1e-6, rear + 1e-6, front - 1e-6)) return false
    }
  }
  return true
}
