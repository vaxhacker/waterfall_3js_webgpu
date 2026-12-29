import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish, Point, Triangle } from '@waterfallsim/studio/graphics/architecture'

// Material numbers above the carved stone and enamel in mask.wgsl.
const bronze = 227,
  recess = 228,
  polished = 229,
  inlay = 230,
  jewel = 231
type XY = [number, number]

/** Each piece is a closed casting, with a bevel that catches light as the
 * camera passes the gate. The back of a raised piece enters the layer below
 * it. Only the crest rises, leaving the brow fitted to the eye sockets. */
export function headdress(s: Settings, tri: Triangle<Finish>, preview: boolean) {
  const relief = s.maskRegalia
  if (!relief) return
  const scale = s.maskScale
  const height = scale * (0.74 + 0.26 * s.maskCrane)
  function point(x: number, y: number, z: number): Point {
    return [
      s.maskX + x * scale * s.maskWidth,
      s.maskY + height * (y + Math.max(0, y - 2.67) * (s.maskCrane - 1) * 0.68),
      s.maskZ + z * scale,
    ]
  }
  // Each outline is convex. Use shared corners, even at a hard normal seam,
  // to keep the light pass and the reflection closed from every angle.
  function plate(outline: XY[], front: number, depth: number, finish: number, cut = 0.18, slope = 0) {
    let x = 0,
      y = 0,
      area = 0
    let previous = outline.at(-1)
    if (!previous) return
    for (const corner of outline) {
      x += corner[0]
      y += corner[1]
      area += previous[0] * corner[1] - previous[1] * corner[0]
      previous = corner
    }
    x /= outline.length
    y /= outline.length
    if (area < 0) outline.reverse()
    const corners = outline.map(([u, v]) => {
      const z = front - slope * (u - x)
      return {
        back: point(u, v, z - depth),
        bevel: point(u, v, z - Math.min(0.11, depth * 0.56)),
        face: point(u + (x - u) * cut, v + (y - v) * cut, z + slope * (u - x) * cut),
      }
    })
    function facet(a: Point, b: Point, c: Point) {
      const x = b[0] - a[0],
        y = b[1] - a[1],
        z = b[2] - a[2]
      const u = c[0] - a[0],
        v = c[1] - a[1],
        w = c[2] - a[2]
      const nx = y * w - z * v,
        ny = z * u - x * w,
        nz = x * v - y * u
      const len = Math.hypot(nx, ny, nz)
      const n: Point = [nx / len, ny / len, nz / len]
      tri(a, b, c, 5.125, finish, n, n, n)
    }
    const first = corners[0]
    let a = corners.at(-1)
    if (!a || !first) return
    for (const b of corners) {
      facet(a.back, b.back, b.bevel)
      facet(a.back, b.bevel, a.bevel)
      facet(a.bevel, b.bevel, b.face)
      facet(a.bevel, b.face, a.face)
      if (a !== first && b !== first) {
        facet(first.face, a.face, b.face)
        facet(first.back, b.back, a.back)
      }
      a = b
    }
  }
  function boss(x: number, y: number, z: number, radius: number, finish: number, count = preview ? 10 : 18) {
    const outline: XY[] = []
    for (let i = 0; i < count; ++i) {
      const t = (i * 2 * Math.PI) / count
      outline.push([x + Math.sin(t) * radius, y + Math.cos(t) * radius])
    }
    plate(outline, z, 0.22, finish, 0.15)
  }

  // Fluted crown. Each ray leaves the same mounting ring at the forehead.
  for (let i = -5; i <= 5; i++) {
    const angle = (0.18 + 0.051 * relief) * i
    const length = 2.65 + 0.76 * relief - 0.057 * Math.abs(i) - 0.18 * Math.abs(i % 2)
    function ray(d: number, offset: number): XY {
      return [d * Math.sin(angle + offset), 1.99 + d * Math.cos(angle + offset)]
    }
    const half = 0.084 + 0.025 * relief
    plate(
      [ray(1.29, -half), ray(length, -half), ray(length, half), ray(1.29, half)],
      0.36,
      1.54,
      bronze,
      0.15,
    )
    plate(
      [ray(1.97, -0.058), ray(length - 0.13, -0.061), ray(length - 0.13, 0.061), ray(1.97, 0.058)],
      0.48,
      0.25,
      Math.abs(i) % 2 ? recess : polished,
      0.26,
    )
  }
  for (const side of [-1, 1]) {
    function wing(outline: XY[], z: number, d: number, finish: number, slope = 0.24, cut = 0.17) {
      plate(
        outline.map(([x, y]) => [x * side, y]),
        z,
        d,
        finish,
        cut,
        slope * side,
      )
    }
    // A deep jamb carries the hinge down past the lip, into the bank.
    const foot = -0.13 - 2.34 * s.maskJaw
    wing(
      [
        [1.64, foot],
        [2.85, foot + 0.35],
        [2.94, 2.82],
        [1.77, 3.11],
      ],
      0.63,
      2.68,
      recess,
    )
    for (let row = 0; row < 3; ++row) {
      const x = 1.67 + 0.4 * row
      wing(
        [
          [x, foot],
          [x + 0.365, foot],
          [x + 0.4, 1.55],
          [x, 1.51],
        ],
        1.11 - 0.13 * row,
        1.08,
        bronze,
      )
      wing(
        [
          [x + 0.116, foot + 0.33],
          [x + 0.254, foot + 0.33],
          [x + 0.266, 1.47],
          [x + 0.114, 1.47],
        ],
        1.19 - 0.13 * row,
        0.24,
        row === 1 ? inlay : polished,
      )
    }
    wing(
      [
        [1.49, foot - 0.41],
        [3.24, foot - 0.41],
        [2.88, foot + 0.22],
        [1.59, foot + 0.22],
      ],
      1.14,
      3.1,
      bronze,
    )
    wing(
      [
        [1.43, foot - 0.98],
        [3.53, foot - 0.98],
        [3.13, foot - 0.24],
        [1.48, foot - 0.24],
      ],
      1.23,
      3.2,
      recess,
    )
    wing(
      [
        [1.49, foot - 0.39],
        [3.27, foot - 0.39],
        [3.21, foot - 0.2],
        [1.52, foot - 0.2],
      ],
      1.31,
      0.27,
      polished,
    )
    // Dark eye bed, vaulted brow and upturned cheek. A thin return along
    // each edge keeps the inlay seated even in a grazing view.
    const eyeY = 0.178 * side * s.maskOdd
    wing(
      [
        [0.18, 2.04 + eyeY],
        [0.6, 2.96],
        [2.52, 3.39],
        [2.08, 2.48 + eyeY],
        [0.59, 1.96 + eyeY],
      ],
      1.43,
      0.92,
      recess,
      0.32,
    )
    wing(
      [
        [0.1, 2.28 + eyeY],
        [0.31, 2.92],
        [2.61, 3.54],
        [2.08, 2.68 + eyeY],
      ],
      1.59,
      1.14,
      bronze,
      0.32,
      0.21,
    )
    wing(
      [
        [0.44, 2.57 + eyeY],
        [0.55, 2.71],
        [2.26, 3.27],
        [2.09, 3.07 + eyeY],
      ],
      1.68,
      0.27,
      polished,
      0.32,
    )
    wing(
      [
        [0.53, 1.41 + eyeY],
        [2.12, 1.92 + eyeY],
        [2.25, 1.09],
        [1.56, 0.18],
        [0.56, 0.65],
      ],
      1.31,
      1.14,
      bronze,
      0.36,
    )
    wing(
      [
        [0.59, 1.38 + eyeY],
        [1.93, 1.78 + eyeY],
        [1.58, 1.46],
        [0.74, 1.2 + eyeY],
      ],
      1.49,
      0.35,
      inlay,
      0.36,
    )
    wing(
      [
        [1.89, 1.13],
        [2.45, 0.52],
        [3.19, 1.48],
        [2.56, 3.03],
        [1.86, 2.45],
      ],
      1.16,
      1.36,
      recess,
    )
    boss(side * 2.53, 1.87, 1.33, 0.72, bronze)
    boss(side * 2.53, 1.87, 1.47, 0.53, recess)
    boss(side * 2.53, 1.87, 1.58, 0.4, polished, 8)
    boss(side * 2.53, 1.87, 1.7, 0.26, inlay, 4)
    // The mouth has a clear span at the sill for the falling sheet.
    wing(
      [
        [0, 0.14],
        [1.53, 0.14],
        [1.67, 0.51],
        [0.27, 0.69],
        [0, 0.59],
      ],
      1.45,
      0.84,
      recess,
      0.21,
    )
    wing(
      [
        [0.17, 0.25],
        [1.58, 0.25],
        [1.49, 0.48],
        [0.17, 0.53],
      ],
      1.57,
      0.4,
      bronze,
      0.21,
    )
  }
  plate(
    [
      [-0.23, 0.78],
      [0.23, 0.78],
      [0.19, 0.2],
      [-0.19, 0.2],
    ],
    1.76,
    0.41,
    polished,
    0.19,
  )
  plate(
    [
      [-0.32, 2.83],
      [0.32, 2.83],
      [0.51, 0.94],
      [0, 0.61],
      [-0.51, 0.94],
    ],
    1.85,
    1.54,
    bronze,
    0.31,
  )
  plate(
    [
      [-0.095, 2.72],
      [0.095, 2.72],
      [0.16, 1.16],
      [0, 0.93],
      [-0.16, 1.16],
    ],
    1.99,
    0.24,
    polished,
    0.42,
  )
  boss(0, 3.19, 1.68, 0.75, recess)
  boss(0, 3.19, 1.81, 0.61, polished)
  boss(0, 3.19, 1.92, 0.47, inlay, 8)
  boss(0, 3.19, 2.04, 0.29, jewel, 4)
}
