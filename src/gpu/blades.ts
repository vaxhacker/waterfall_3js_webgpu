import type { Finish, Point, Triangle } from '@waterfallsim/studio/graphics/architecture'

// The low 16 bits hold the blade's shade. The next two indicate the
// left edge, midrib, right edge or stalk. A station is in twenty-fourths of
// the length, shared by all blade profiles and both levels of detail.
// The sign still identifies the upstream strip for riverBank().
type Outline = { breadth: number; envelope: number; left: number; right: number }[]
const profiles: Outline[] = []
const grasses: Outline[] = []
const inverseLength = 1 / Math.hypot(0.45, 0.85)
function profile(segments: number, grass: boolean) {
  const kept = grass ? grasses : profiles
  kept[segments] ??= Array.from({ length: segments }, (_, i) => {
    const tip = i + 1 === segments
    const t = (i + 1) / segments
    const edge = Math.round(24 * t) << 18
    // Grass keeps its width past the middle, then runs out to a long point.
    const breadth = grass
      ? 1 - 0.94 * Math.max(0, (t - 0.35) / 0.65) ** 1.6
      : tip
        ? 0
        : Math.sin(Math.PI * t) ** 0.74 * (segments > 4 && i % 2 ? 0.78 : 1)
    // This smooth envelope contains the teeth of the scanned leaflet.
    // Keep its coordinates in sync with fanLocal in the vertex shader.
    const envelope = tip ? 0 : Math.min(1, 0.092 * (1 - t) + 1.07 * Math.sin(Math.PI * t))
    return { breadth, envelope, left: edge, right: edge + ((tip && !grass ? 1 : 2) << 16) }
  })
  return kept[segments]
}
export function bankBlades(tri: Triangle<Finish>, preview: boolean) {
  const finish: Point = [0, 0, 0]
  function blade(
    root: Point,
    angle: number,
    length: number,
    rise: number,
    width: number,
    mat: number,
    shade: number,
    droop = 0.2,
    segments = 3,
    detailed = false,
  ) {
    const c = Math.cos(angle),
      d = Math.sin(angle)
    const narrow = mat < 10
    const stalk = mat >= 10 && mat < 11 && segments === 3
    const twist = detailed ? c * 0.38 - d * 0.23 : c * 0.56 - d * 0.29
    const point = (t: number, side: number): Point => {
      const run = length * t * (narrow ? 0.39 + 0.61 * t : 1)
      const w = side * width + (detailed ? 0.033 * length * (c - d) * t * t : 0)
      return [
        root[0] + run * c - d * w,
        root[1] + rise * t + droop * t * (1 - t) + w * twist * t,
        root[2] + run * d + c * w,
      ]
    }
    // All blade normals have the same inclination. Normalize once so
    // rooting can apply the bend weight without measuring each corner.
    const n: Point = [c * 0.45 * inverseLength, 0.85 * inverseLength, d * 0.45 * inverseLength]
    // Detailed hemp can widen each leaflet independently in the vertex
    // shader. Fit the turn (6 bits), half-width in 2 mm units (5 bits)
    // and pitch (5 bits) into the existing low word. Smooth normals can
    // then track the same parabolic bend, even on four-section previews.
    const tone = detailed
      ? ((Math.round(angle * (32 / Math.PI)) & 63) << 10) +
        Math.max(1, Math.min(31, Math.round(16 + (15 * rise) / length)))
      : Math.round(shade * 32768)
    const span = detailed ? 0.092 : stalk ? 0.84 : narrow ? 0.8 : 0.12
    const outline = profile(segments, narrow)
    let left = point(0, -span),
      right = point(0, span)
    let a = detailed ? tone + (Math.round(width * span * 500) << 5) : tone,
      b = a + (2 << 16)
    for (let j = 0; j < segments; j++) {
      const t = (j + 1) / segments
      const { breadth: spanAt, envelope, left: l, right: r } = outline[j]!
      const breadth = detailed ? envelope : spanAt
      const nextRight = point(t, breadth)
      if (narrow) {
        // Grass keeps its direction here. The shader widens it on screen.
        const from = point(j / segments, 0),
          to = point(t, 0)
        const size = 1 / Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
        for (const k of [0, 1, 2] as const) n[k] = (to[k] - from[k]) * size
      }
      finish[0] = a
      finish[1] = b
      const value = detailed ? tone + (Math.round(width * breadth * 500) << 5) : tone
      finish[2] = value + r
      tri(left, right, nextRight, mat, finish, n)
      if (!breadth) break
      const nextLeft = point(t, -breadth)
      finish[1] = value + r
      finish[2] = value + l
      tri(left, nextRight, nextLeft, mat, finish, n)
      left = nextLeft
      right = nextRight
      a = value + l
      b = value + r
    }
  }
  // The leaf joints sit at the rings of the moving stalk. A single tall
  // triangle cannot follow the varying wind displacement at those joints.
  function stem(root: Point, h: number, radius: number, mat: number, tiers: number, start: number) {
    const sides = preview ? 3 : 4
    const bottom = (3 << 16) + Math.round(0.87 * 32768)
    const top = (24 << 18) + bottom
    const lowerTone: Point = [bottom, top, bottom]
    const upperTone: Point = [top, top, bottom]
    const ring = (t: number) => {
      const r = radius * (1 - 0.68 * t)
      return Array.from({ length: sides }, (_, i): Point => {
        const a = (2 * Math.PI * i) / sides
        return [root[0] + r * Math.cos(a), root[1] + h * t, root[2] + r * Math.sin(a)]
      })
    }
    let lower = ring(0)
    for (let j = start > 0 ? 0 : 1; j <= tiers; j++) {
      const upper = ring(start + (j / tiers) * (1 - start))
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides
        tri(lower[i]!, upper[i]!, lower[k]!, mat, lowerTone, root)
        tri(upper[i]!, upper[k]!, lower[k]!, mat, upperTone, root)
      }
      lower = upper
    }
  }
  return { blade, stem }
}
