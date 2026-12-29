import { reliefMaterial, reliefSetting } from '@waterfallsim/studio/graphics/reliefs'
import { Triangle, Vector3 } from 'three'
import { square } from '@waterfallsim/studio/graphics/branch-field'
import { automated } from '@waterfallsim/studio/scene/moss-growth'
import { stationX } from '@waterfallsim/studio/scene/station'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { blossom, strandCode, type Strand, type VineParts } from '@waterfallsim/studio/graphics/vine-parts'

export function hasVines(s: Settings) {
  return s.vineDensity > 0 || s.vineDrop > 0 || automated(s, 'vineDensity') || automated(s, 'vineDrop')
}

/** Root filaments on the same triangles used for rendering. Each climbing
 * path is a convex combination of two edges and remains on its support.
 * Draw probabilities are per strand, independent of the landscape RNG.
 * The facets of a fine mesh are too small to climb, so there every vine
 * hangs. */
export function creepers(
  vertices: Float32Array,
  s: Settings,
  preview: boolean,
  parts: VineParts,
  fine = false,
) {
  const strands: Strand[] = []
  let seed = 307 + Math.round(s.terrainSeed) * 1664525
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const props: number[] = [],
    rocks: number[] = []
  const step = 24
  // A bounded, weighted reservoir limits memory even in very dense scans.
  const limits = [preview ? 90 : 340, preview ? 128 : 435]
  const counts = [0, 0]
  const p = new Vector3(),
    u = new Vector3(),
    v = new Vector3()
  const station = s.region === 'Power station'
  for (let i = 0; i < vertices.length; i += step) {
    const mat = vertices[i + 6]!
    if (mat !== 0 && mat !== 4 && Math.floor(mat) !== 6) continue
    const prop = mat !== 0
    const shade = vertices[i + 7]!
    if (shade < 0 || mat === 6.4375 || mat === reliefMaterial || mat === reliefSetting) continue
    if (prop && station && (Math.round(shade) === 4 || Math.round(shade) >= 6)) continue
    const near = vertices[i + 5]!
    if (near < -0.66 || Math.abs(vertices[i + 4]!) > 0.91) continue
    p.fromArray(vertices, i)
    if (Math.abs(p.x) > 18 || p.z < -12 || p.z > 16 || p.y > 18) continue
    u.fromArray(vertices, i + 8)
    v.fromArray(vertices, i + 16)
    const ymin = Math.min(p.y, u.y, v.y),
      ymax = Math.max(p.y, u.y, v.y)
    if (ymax < 0.47 || ymax - ymin < (fine ? 0.05 : 0.32)) continue
    const area = u.sub(p).cross(v.sub(p)).length() * 0.5
    if (area < (fine ? 0.004 : 0.036) || area > 130) continue
    const samples = Math.min(46, Math.floor(area * (prop ? 2.1 : 0.91) + random()))
    const index = prop ? 1 : 0
    const pool = prop ? props : rocks,
      limit = limits[index]!
    for (let j = 0; j < samples; j++) {
      const n = counts[index]! + 1
      counts[index] = n
      const place = n <= limit ? n - 1 : Math.floor(n * random())
      if (place < limit) pool[place] = i
    }
  }
  const axis = new Vector3(0, 1, 0)
  for (const pool of [props, rocks]) {
    const prop = pool === props
    for (const i of pool) {
      const corners = [0, 8, 16]
        .map(offset => new Vector3().fromArray(vertices, i + offset))
        .sort((a, b) => a.y - b.y)
      const face = new Vector3().fromArray(vertices, i + 3).normalize()
      const across = face.clone().cross(axis).normalize()
      const low = corners[0]!,
        middle = corners[1]!,
        high = corners[2]!
      const origin = low.clone().lerp(middle, random() * 0.52)
      const goal = high.clone().lerp(middle, random() * 0.44)
      // Nothing climbs the wall between the gate piers, behind the falls.
      // Whatever stands in front of the dam and reaches past them keeps its vines.
      const dam = origin.z < -1.5 || Math.max(...corners.map(point => Math.abs(point.x))) < 2.6
      if (
        station &&
        prop &&
        dam &&
        origin.y < 6.2 &&
        Math.min(origin.x, goal.x) < stationX + 3.4 &&
        Math.max(origin.x, goal.x) > stationX - 3.4
      )
        continue
      const shade = random(),
        priority = 0.002 + 0.996 * random()
      const hang = random() < 0.37 || fine
      if (goal.y < 0.32 || goal.y <= origin.y + (fine ? 0 : 0.13)) continue
      // Trim the occupied span at the waterline, never across air.
      if (origin.y < 0.02) origin.lerp(goal, (0.02 - origin.y) / (goal.y - origin.y))
      const length = fine ? 0.3 + 1.1 * random() : Math.min(origin.distanceTo(goal), 0.66 + 3.56 * random())
      if (length < 0.16) continue
      if (hang) origin.copy(goal)
      const start = hang ? 0 : random() * (1 - length / origin.distanceTo(goal))
      const exposed = length / Math.max(0.051, origin.distanceTo(goal))
      const count = Math.min(23, Math.ceil(length * 6) + 1)
      const halfWidth = 0.006 + 0.012 * random()
      const size = (0.58 + 0.82 * random()) * (prop ? 1.04 : 1)
      const phase = 6.28 * random()
      function point(t: number) {
        const pos = hang
          ? origin.clone().addScaledVector(axis, -t * Math.min(length, origin.y - 0.02))
          : origin.clone().lerp(goal, start + exposed * t)
        if (!hang)
          pos.lerp(
            middle,
            Math.min(0.25, 0.13 / Math.max(0.2, length)) * (0.5 + 0.48 * Math.sin(phase + length * t * 5)),
          )
        else pos.addScaledVector(across, 0.082 * Math.sin(length * t * 3.4 + phase) * t)
        return pos.addScaledVector(face, 0.021 + 0.006 * Math.cos(phase + 13 * t) + (hang ? 0.14 * t : 0))
      }
      const path = [point(0)]
      while (path.length <= count) {
        const next = point(path.length / count)
        if (next.y < 0) break
        path.push(next)
      }
      if (path.length < 2) continue
      const strand = { priority, prop, hang },
        code = strandCode(strand)
      const heading = path.map(
        (p, j) =>
          path[j + 1]
            ?.clone()
            .sub(path[j - 1] ?? p)
            .normalize() ??
          p
            .clone()
            .sub(path[j - 1]!)
            .normalize(),
      )
      const facet = new Triangle(low, middle, high),
        rise = across.clone().cross(face)
      for (let j = 1; j < path.length; j++) {
        const f = j / count,
          foot = path[j]!,
          along = heading[j]!,
          at = code | Math.round(255 * 0.949 * f)
        const wide = (t: number) => 0.6 * halfWidth * (1 - 0.7 * t)
        // A creeper has no secondary wood. Use its strand byte for the
        // preceding joint's reach so growth spans exactly one section.
        const before = 0.949 * ((j - 1) / count)
        parts.wood(
          path[j - 1]!,
          foot,
          wide(f - 1 / count),
          wide(f),
          heading[j - 1]!,
          along,
          face,
          face,
          [0.75 * (1 - f), before, shade, 0],
          at,
        )
        if (!hang && !preview) {
          const support = foot.clone().addScaledVector(face, -foot.clone().sub(low).dot(face))
          const lee = square.map(([x, y]) =>
            support
              .clone()
              .addScaledVector(across, 0.12 * x)
              .addScaledVector(rise, 0.12 * y),
          )
          if (lee.every(corner => facet.containsPoint(corner)))
            parts.shade(
              lee.map(corner => corner.addScaledVector(face, 0.004)),
              at,
            )
        }
        const young = f ** 4
        for (let k = 0; k < (preview ? 1 : 2); k++) {
          const sign = (j + k) % 2 === 0 ? 1 : -1
          const [a, b, c, d] = [random(), random(), random(), random()] as const
          const long = size * (0.12 + 0.14 * c) * (1 - 0.5 * f)
          const arm = across
            .clone()
            .multiplyScalar(sign)
            .addScaledVector(face, 0.35 + 0.5 * a)
            .addScaledVector(axis, 0.7 * b - 0.35)
            .normalize()
            .multiplyScalar(long * (0.3 + 0.4 * d))
          const tip = across
            .clone()
            .multiplyScalar(sign * (0.25 + 0.6 * b))
            .addScaledVector(axis, 0.9 * young - 0.95 + 0.4 * (d - 0.5))
            .addScaledVector(face, 0.08 + 0.25 * a)
            .normalize()
          const front = face
            .clone()
            .addScaledVector(axis, 0.3 + 0.5 * d)
            .addScaledVector(across, sign * (0.5 * a - 0.1))
          parts.leaf(
            foot,
            long,
            arm,
            0.86 + 0.3 * d,
            tip,
            front,
            [young, b, (13 * a) % 1, 0],
            [c, a, d, b],
            at,
            false,
          )
        }
        if (!preview && j % 3 === 1 && shade < 0.8) {
          const [a, b, c] = [
            (j * 0.618 + shade) % 1,
            (j * 0.382 + priority) % 1,
            (j * 0.755 + phase) % 1,
          ] as const
          const arm = face
            .clone()
            .addScaledVector(across, 1.2 * (a - 0.5))
            .addScaledVector(axis, 0.3 - 0.4 * b)
            .normalize()
            .multiplyScalar(0.12 + 0.05 * c)
          const front = face
            .clone()
            .addScaledVector(across, 1.2 * (b - 0.5))
            .addScaledVector(axis, 0.8 * c - 0.45)
            .normalize()
          parts.bloom(
            foot,
            0.044 + 0.016 * b,
            arm,
            Math.min(1, 0.25 + 1.3 * (1 - f) * (0.4 + a)),
            front,
            [a, b, c, 0],
            at | blossom,
          )
        }
      }
      parts.close()
      strands.push(strand)
    }
  }
  return strands
}
