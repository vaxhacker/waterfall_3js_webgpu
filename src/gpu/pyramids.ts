import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish, Point, Triangle } from '@waterfallsim/studio/graphics/architecture'
import { insetRelief } from '@waterfallsim/studio/graphics/reliefs'

const plain = 6,
  ashlar = 6.125,
  gilding = 6.25,
  carving = 6.375,
  weathered = 6.4375
const { sin, cos, max, min, hypot, floor, round, imul, PI } = Math

/** The same number from 0 to 1 every time for three whole numbers. */
function chance(a: number, b: number, c: number) {
  let h = imul(a, 374761393) ^ imul(b, 668265263) ^ imul(c, 1274126177)
  h = imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function rough(x: number, y: number, seed: number) {
  const i = floor(x),
    j = floor(y),
    u = x - i,
    v = y - j
  const a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v)
  return (
    (1 - b) * ((1 - a) * chance(i, j, seed) + a * chance(i + 1, j, seed)) +
    b * ((1 - a) * chance(i, j + 1, seed) + a * chance(i + 1, j + 1, seed))
  )
}

/** Three weathered pyramids, and an obelisk on each wall beside the falls. */
export function pyramids(s: Settings, tri: Triangle<Finish>, preview: boolean) {
  const quad = (
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    kind: number,
    normal?: Point,
    tone: number[] = [1, 1, 1, 1],
  ) => {
    tri(a, b, c, kind, [tone[0]!, tone[1]!, tone[2]!], normal)
    tri(a, c, d, kind, [tone[0]!, tone[2]!, tone[3]!], normal)
  }

  function pyramid(seed: number, x: number, z: number, size: number) {
    const height = size * s.monumentHeight,
      base = 0.78 * size
    const rise = height / s.tiers,
      retreat = base / s.tiers
    // Few tiers build a step pyramid. With more, each ledge narrows to one
    // thick course among the thin ones that the shader lays.
    const ledge = min(1, max(0.35, (28 - s.tiers) / 11))
    const capped = s.tiers - max(1, round(s.tiers * 0.069))
    const columns = preview || s.tiers < 12 ? 10 : 18
    // Each row ends a riser or a tread. The place tells the shader which: 128 a
    // step, 64 more on a wide tread. A narrow one counts as part of the slope, or
    // it draws a bright line. The big steps of a step pyramid have a worn edge.
    const arris = s.tiers < 12 ? 0.07 : 0,
      tread = ledge > 0.4 ? 64 : 0
    const rows: [y: number, r: number, place: number][] = [
      [-s.depth - 0.2, base, 0],
      [0, base, 0],
    ]
    for (let i = 1; i <= capped; i++) {
      const y = rise * i,
        r = base - retreat * (i - ledge)
      if (arris) rows.push([y - arris, r, 128 * i])
      rows.push([y, r - arris, 128 * i + (arris && tread)], [y, base - retreat * i, 128 * i + tread])
    }
    const crown = base - retreat * capped,
      top = rise * capped

    for (let side = 0; side < 4; side++) {
      const angle = 0.54 + (side * PI) / 2,
        nx = sin(angle),
        nz = cos(angle)
      const at = (u: number, y: number, r: number): Point => [x + nx * r + nz * u, y, z + nz * r - nx * u]
      tri([x, 0.05, z], at(-base, 0.05, base), at(base, 0.05, base), 4, 0.8)
      tri(at(-crown, top, crown), at(crown, top, crown), [x, height, z], gilding, 1)

      // rockVS lowers each point by its loss times the erosion. A course can
      // settle onto the one below, but never through it. The last one stays up
      // to carry the gilded cap. Steps of 1/512 stay exact beside any place, so
      // that neighbours still meet.
      const loss = (row: number, column: number, u: number, y: number) => {
        if (y <= 0 || row === rows.length - 1) return 0
        const edge = column % columns === 0,
          step = round(y / rise)
        if (edge) return 0.1 + 0.9 * chance(step, seed + ((side + column / columns) % 4), 5) ** 3
        const key = seed + side
        return (
          0.07 * chance(step, column, key) +
          0.12 * rough(u * 1.7, y * 1.3, key) +
          1.3 * max(0, rough(u * 0.5, y * 0.36, key + 40) - 0.6)
        )
      }
      let below: { p: Point; d: number }[] = []
      rows.forEach(([y, r, place], row) => {
        const line = Array.from({ length: columns + 1 }, (_, c) => {
          const reach = max(0.7 * r, r - 0.45)
          const u = c === 0 ? -r : c === columns ? r : reach * ((2 * (c - 1)) / (columns - 2) - 1)
          const d = loss(row, c, u, y)
          return {
            p: at(u, y, r),
            d: row ? floor(512 * min(d, below[c]!.d + y - rows[row - 1]![0])) / 512 : 0,
          }
        })
        for (let c = 0; row && c < columns; c++) {
          const ring = [below[c]!, below[c + 1]!, line[c + 1]!, line[c]!]
          const [a, b, e, f] = ring.map(({ p, d }): Point => [p[0], p[1] - 0.5 * d, p[2]]) as [
            Point,
            Point,
            Point,
            Point,
          ]
          const v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]] as const,
            w = [f[0] - b[0], f[1] - b[1], f[2] - b[2]] as const
          const n: Point =
            !tread && y === rows[row - 1]![0]
              ? [nx * height, base, nz * height]
              : [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]]
          const l = hypot(...n) || 1
          const finish = ring.map(({ d }, k) => 1 + d + 2 * (place + 2 * c + (k > 1 ? 1 : 0)))
          quad(
            ring[0]!.p,
            ring[1]!.p,
            ring[2]!.p,
            ring[3]!.p,
            weathered,
            [n[0] / l, n[1] / l, n[2] / l],
            finish,
          )
        }
        below = line
      })

      // The tallest keeps its smooth casing near the top, over a ragged edge.
      if (size < 19 || s.tiers < 25) continue
      // A little darker than the walls, or it reads as snow at night.
      const tone = [0.88, 0.88, 0.88, 0.88]
      const teeth = 26,
        thick = 0.2,
        lid = top + 0.03,
        inner = crown - 0.06
      const skin = (u: number, y: number, inset = 0) => {
        const r = base * (1 - y / height) + retreat * ledge + 0.04
        return at(u * r, y, r - inset)
      }
      const hem = (t: number) =>
        height * 0.74 + 0.17 * floor(12 * rough(t * 0.21, side, seed) + 2 * chance(t, side, seed))
      for (let t = 0; t < teeth; t++) {
        const u = (2 * t) / teeth - 1,
          v = (2 * (t + 1)) / teeth - 1,
          y = hem(t)
        quad(skin(u, y), skin(v, y), skin(v, lid), skin(u, lid), ashlar, undefined, tone)
        quad(
          skin(u, lid),
          skin(v, lid),
          at(v * inner, lid, inner),
          at(u * inner, lid, inner),
          ashlar,
          undefined,
          tone,
        )
        quad(skin(u, y, thick), skin(v, y, thick), skin(v, y), skin(u, y), ashlar, [0, -1, 0], tone)
        const next = t ? hem(t - 1) : y,
          turn = next > y ? -1 : 1
        if (next !== y)
          quad(
            skin(u, y),
            skin(u, next),
            skin(u, next, thick),
            skin(u, y, thick),
            ashlar,
            [turn * nz, 0, -turn * nx],
            tone,
          )
      }
    }
  }
  pyramid(10, -8.8 * s.monumentSpacing, -17.8, 14.1)
  pyramid(20, 9.4 * s.monumentSpacing, -14, 11.25)
  pyramid(30, 1.1 * s.monumentSpacing, -32, 19.1)

  type Level = readonly [y: number, width: number, depth: number]
  /** A square stack of sloping faces, closed on top. */
  function stack(x: number, z: number, kind: number, ...levels: Level[]) {
    const ring = ([y, w, d]: Level): Point[] => [
      [x - w, y, z + d],
      [x + w, y, z + d],
      [x + w, y, z - d],
      [x - w, y, z - d],
    ]
    for (let i = 1; i < levels.length; i++) {
      const a = ring(levels[i - 1]!),
        b = ring(levels[i]!)
      for (let k = 0; k < 4; k++) quad(a[k]!, a[(k + 1) % 4]!, b[(k + 1) % 4]!, b[k]!, kind)
    }
    const [a, b, c, d] = ring(levels.at(-1)!) as [Point, Point, Point, Point]
    quad(a, b, c, d, kind)
  }
  // The pool reads its bed from material 4, just inside the stone in view.
  function bed(x: number, z: number, w: number, d: number, y: number) {
    quad(
      [x - w, y, z + d],
      [x + w, y, z + d],
      [x + w, y, z - d],
      [x - w, y, z - d],
      4,
      undefined,
      [0.9, 0.9, 0.9, 0.9],
    )
  }
  const foot = -s.depth - 0.1
  for (const side of [-1, 1]) {
    const x = -0.72 + side * 6.04,
      z = -4.15
    stack(x, z, ashlar, [foot, 1.06, 1.12], [4.63, 0.933, 0.986])
    bed(x, z, 0.92, 0.97, 4.62)
    if (side === 1) {
      // Follow the sloping face as the depth of the pool changes.
      insetRelief(tri, 'ship', (u, v, d) => {
        const y = 4.04 + v
        const taper = 1 - 0.12 * ((y + s.depth + 0.1) / (4.73 + s.depth))
        return [x + u, y, z + 1.12 * taper + d]
      })
    }
    // A fillet and a hollow cornice, then the plinth and the obelisk.
    stack(
      x,
      z,
      plain,
      [4.49, 0.93, 0.98],
      [4.54, 0.98, 1.03],
      [4.6, 0.98, 1.03],
      [4.65, 0.92, 0.97],
      [4.7, 0.935, 0.985],
      [4.78, 0.98, 1.03],
      [4.83, 1.06, 1.11],
      [4.94, 1.06, 1.11],
    )
    stack(x, z, plain, [4.94, 0.6, 0.6], [5.05, 0.59, 0.59], [5.07, 0.45, 0.45], [5.21, 0.43, 0.43])
    stack(x, z, carving, [5.21, 0.28, 0.28], [8.02, 0.185, 0.185])
    stack(x, z, gilding, [8.02, 0.185, 0.185], [8.64, 0.002, 0.002])
    for (let j = 0; j < 5; j++) {
      const u = x + side * (1.68 + j * 1.43)
      const y = 4.18 - j * 0.58 + 0.22 * chance(j, side, 7)
      stack(u, -4.4, ashlar, [foot, 0.72, 1.21], [y, 0.72, 1.17])
      bed(u, -4.4, 0.69, 1.16, y - 0.01)
      // A coping stone that hangs over the wall.
      const t = y + 0.14 + 0.05 * chance(j, 0, side),
        d = 1.23 + 0.05 * chance(0, j, 9)
      stack(u, -4.4, plain, [y, 0.68, 1.15], [y, 0.76, d], [t, 0.75, d - 0.02])
    }
  }
}
