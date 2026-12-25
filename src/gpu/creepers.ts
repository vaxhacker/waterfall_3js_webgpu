import { reliefMaterial, reliefSetting } from './reliefs'
import { Vector3 } from 'three'
import { hasMacroRoute } from '../sim/macro-dials'
import { stationX } from '../sim/station'
import type { Settings } from '../sim/settings'
type Point = [number, number, number]
type Facet = (a: Point, b: Point, c: Point, kind: number, age: number, join: Point) => void

export function hasVines(s: Settings) {
  return (
    s.vineDensity > 0 ||
    s.vineDrop > 0 ||
    !!s.routes.vineDensity ||
    !!s.routes.vineDrop ||
    hasMacroRoute(s, (key) => key === 'vineDensity' || key === 'vineDrop')
  )
}

/** Root filaments on the same triangles used for rendering. Each climbing
 * path is a convex combination of two edges and remains on its support.
 * Draw probabilities are per strand, independent of the landscape RNG.
 * The facets of a fine mesh are too small to climb, so there every vine
 * hangs. */
export function creepers(vertices: Float32Array, s: Settings, preview: boolean, emit: Facet, fine = false) {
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
  const vertex = (a: Vector3): Point => a.toArray()
  const axis = new Vector3(0, 1, 0)
  for (const pool of [props, rocks]) {
    const prop = pool === props
    for (const i of pool) {
      const corners = [0, 8, 16]
        .map((offset) => new Vector3().fromArray(vertices, i + offset))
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
      const dam = origin.z < -1.5 || Math.max(...corners.map((point) => Math.abs(point.x))) < 2.6
      if (station && prop && dam && origin.y < 6.2 &&
        Math.min(origin.x, goal.x) < stationX + 3.4 && Math.max(origin.x, goal.x) > stationX - 3.4) continue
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
      let previous = point(0)
      for (let j = 1; j <= count; j++) {
        const f = j / count
        const end = point(f)
        if (end.y < 0 || previous.y < 0) break
        const age = (prop ? 2 : 0) + (hang ? 4 : 0) + f * 0.949
        const thickness = halfWidth * (1 - 0.6 * f)
        const a = vertex(previous.clone().addScaledVector(across, -thickness))
        const b = vertex(previous.clone().addScaledVector(across, thickness))
        const c = vertex(end.clone().addScaledVector(across, thickness))
        const d = vertex(end.clone().addScaledVector(across, -thickness))
        const join = vertex(previous)
        emit(a, b, c, 13 + priority, age, join)
        emit(a, c, d, 13 + priority, age, join)
        const base = vertex(end)
        for (let k = 0; k < (preview ? 1 : 2); k++) {
          const dir = across.clone().multiplyScalar((j + k) % 2 === 0 ? 1 : -1)
          dir
            .addScaledVector(face, 0.22 + random() * 0.76)
            .addScaledVector(axis, random() * 1.32 - 0.73)
            .normalize()
          const scale = size * (0.096 + 0.136 * random()) * (1 - 0.39 * f)
          const tangent = dir
            .clone()
            .cross(face)
            .normalize()
            .multiplyScalar(scale * (0.29 + 0.19 * random()))
          const tip = vertex(
            end
              .clone()
              .addScaledVector(dir, scale)
              .addScaledVector(axis, -0.09 * scale),
          )
          const heart = end.clone().addScaledVector(dir, scale * 0.41)
          const left = vertex(heart.clone().sub(tangent))
          const right = vertex(heart.clone().add(tangent))
          const mid = vertex(heart.clone().addScaledVector(face, scale * 0.158))
          emit(base, left, mid, 14 + priority, age, base)
          emit(mid, left, tip, 14 + priority, age, base)
          emit(base, mid, right, 14 + priority, age, base)
          emit(mid, tip, right, 14 + priority, age, base)
        }
        if (!preview && j % 3 === 1 && shade < 0.8) {
          const head = end.clone().addScaledVector(face, 0.092)
          const center = vertex(head)
          for (let petal = 0; petal < 5; petal++) {
            const at = (a: number) =>
              vertex(
                head
                  .clone()
                  .addScaledVector(axis, 0.042 * Math.sin(a))
                  .addScaledVector(across, 0.042 * Math.cos(a))
                  .addScaledVector(face, 0.025),
              )
            const a = petal * Math.PI * 0.4
            emit(center, at(a - 0.49), at(a + 0.49), 15 + priority, age, base)
          }
        }
        previous = end
      }
    }
  }
}
